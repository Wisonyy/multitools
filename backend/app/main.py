"""API de MultiTools Online para las herramientas PDF que necesitan servidor.

Privacidad: los archivos se procesan en memoria y se descartan al responder.
No se guardan, no se registran sus contenidos ni las contraseñas.
La única excepción es «Guardar en mi cuenta» (accounts.py): solo si el usuario lo pide,
cifrado y con borrado automático a los pocos días.
"""

import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel, Field

from . import accounts, config
from .db import init_db
from .compress import LEVELS, compress_pdf
from .office import FORMATS as OFFICE_FORMATS
from .office import OfficeUnavailableError, convert_to_pdf
from .pdf_common import PdfInputError
from .protect import protect_pdf
from .translate import TranslateInputError, TranslateUnavailableError, available_languages, translate_texts
from .unlock import unlock_pdf

@asynccontextmanager
async def lifespan(_app: FastAPI):
    if config.accounts_enabled():
        init_db()
        accounts.start_cleanup_thread()
    yield


app = FastAPI(
    lifespan=lifespan,
    title="MultiTools Online API",
    version="1.0.0",
    docs_url=None,  # sin páginas de documentación públicas
    redoc_url=None,
    openapi_url=None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.ALLOWED_ORIGINS,
    allow_methods=["GET", "POST", "DELETE"],
    allow_credentials=True,  # cookie de sesión de las cuentas
    allow_headers=["*"],
    expose_headers=["X-Original-Size", "X-Result-Size", "X-Images-Compressed"],
)

_jobs = threading.BoundedSemaphore(config.MAX_CONCURRENT_JOBS)
_MAX_BODY = config.MAX_UPLOAD_BYTES + 64 * 1024  # margen para los campos del formulario


@app.middleware("http")
async def limit_body_size(request: Request, call_next):
    """Rechaza peticiones demasiado grandes antes de leerlas."""
    length = request.headers.get("content-length")
    if length is not None and (not length.isdigit() or int(length) > _MAX_BODY):
        limit = config.MAX_UPLOAD_BYTES // config.MB
        return JSONResponse({"detail": f"El archivo supera el máximo de {limit} MB."}, status_code=413)
    return await call_next(request)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(PdfInputError)
@app.exception_handler(TranslateInputError)
async def input_error(_request: Request, exc: ValueError):
    return JSONResponse({"detail": str(exc)}, status_code=400)


def _read_upload(file: UploadFile) -> bytes:
    data = file.file.read(config.MAX_UPLOAD_BYTES + 1)
    if len(data) > config.MAX_UPLOAD_BYTES:
        raise HTTPException(413, f"El archivo supera el máximo de {config.MAX_UPLOAD_BYTES // config.MB} MB.")
    return data


def _run_job(fn, *args, **kwargs):
    """Ejecuta un trabajo pesado limitando cuántos van a la vez."""
    if not _jobs.acquire(timeout=30):
        raise HTTPException(503, "El servidor está ocupado. Inténtalo de nuevo en unos segundos.")
    try:
        return fn(*args, **kwargs)
    except (PdfInputError, TranslateInputError, HTTPException):
        raise
    except TranslateUnavailableError as exc:
        raise HTTPException(503, "La traducción entre estos idiomas no está disponible ahora.") from exc
    except OfficeUnavailableError as exc:
        raise HTTPException(503, "La conversión de documentos no está disponible ahora. Inténtalo más tarde.") from exc
    except MemoryError as exc:
        raise HTTPException(413, "El archivo es demasiado grande para procesarlo.") from exc
    except Exception as exc:  # no mostramos detalles internos al usuario
        raise HTTPException(500, "No se pudo procesar el archivo. Comprueba que no esté dañado.") from exc
    finally:
        _jobs.release()


def _pdf_response(data: bytes, original_size: int, **extra_headers) -> Response:
    headers = {"X-Original-Size": str(original_size), "X-Result-Size": str(len(data)), **extra_headers}
    return Response(content=data, media_type="application/pdf", headers=headers)


@app.get("/api/health")
def health():
    return {"status": "ok"}


# Las rutas son funciones normales (no async): FastAPI las ejecuta en otro hilo
# y así un PDF pesado no bloquea al resto de visitantes.
@app.post("/api/pdf/compress")
def compress(file: UploadFile = File(...), level: str = Form("recomendada")):
    if level not in LEVELS:
        raise HTTPException(422, "Nivel de compresión no válido.")
    data = _read_upload(file)
    result, images = _run_job(compress_pdf, data, level)
    return _pdf_response(result, len(data), **{"X-Images-Compressed": str(images)})


@app.post("/api/pdf/protect")
def protect(
    file: UploadFile = File(...),
    password: str = Form(...),
    allow_print: bool = Form(True),
    allow_copy: bool = Form(False),
):
    data = _read_upload(file)
    result = _run_job(protect_pdf, data, password, allow_print=allow_print, allow_copy=allow_copy)
    return _pdf_response(result, len(data))


@app.post("/api/pdf/unlock")
def unlock(file: UploadFile = File(...), password: str = Form("")):
    """Quita la contraseña y las restricciones de un PDF (requiere la contraseña si la tiene)."""
    data = _read_upload(file)
    result = _run_job(unlock_pdf, data, password)
    return _pdf_response(result, len(data))


@app.post("/api/office/to-pdf")
def office_to_pdf(file: UploadFile = File(...), kind: str = Form(...)):
    """Convierte un documento de Word, Excel o PowerPoint a PDF."""
    if kind not in OFFICE_FORMATS:
        raise HTTPException(422, "Tipo de documento no válido.")
    data = _read_upload(file)
    result = _run_job(convert_to_pdf, data, file.filename or "", kind)
    return _pdf_response(result, len(data))


class TranslateRequest(BaseModel):
    source: str = Field(min_length=2, max_length=5)
    target: str = Field(min_length=2, max_length=5)
    texts: list[str] = Field(max_length=400)


@app.get("/api/translate/languages")
def translate_languages():
    """Idiomas disponibles según los modelos instalados en el servidor."""
    return {"languages": available_languages()}


@app.post("/api/translate")
def translate(body: TranslateRequest):
    """Traduce una lista de párrafos. El texto no se guarda ni se registra."""
    return {"texts": _run_job(translate_texts, body.texts, body.source, body.target)}


app.include_router(accounts.router)
