"""Cuentas con «Iniciar sesión con Google» y archivos guardados durante unos días.

- Solo se guarda de Google: identificador de cuenta, correo y nombre.
- La sesión es una cookie HttpOnly con un token aleatorio; en la base de datos solo está su hash.
- Las peticiones que cambian algo deben venir de nuestra propia web (comprobación de Origin).
"""

import hashlib
import secrets
import threading
import time
import uuid
from datetime import timedelta
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, Response, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from . import config, storage
from .db import AuthSession, SessionLocal, StoredFile, User, get_db, utcnow

COOKIE = "mt_session"
router = APIRouter(prefix="/api")


# ---------- Google ----------


def _verify_with_google(credential: str) -> dict:
    """Comprueba la firma, el emisor, la audiencia y la caducidad del token de Google."""
    from google.auth.transport import requests as google_requests
    from google.oauth2 import id_token

    return id_token.verify_oauth2_token(credential, google_requests.Request(), config.GOOGLE_CLIENT_ID)


# Se puede sustituir en los tests (no hay acceso real a Google)
verify_google_credential = _verify_with_google


# ---------- Utilidades ----------


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _require_enabled():
    if not config.accounts_enabled():
        raise HTTPException(503, "Las cuentas de usuario no están disponibles en este momento.")


def _check_origin(request: Request):
    """Protección CSRF: las acciones con sesión solo se aceptan desde nuestra web."""
    origin = request.headers.get("origin")
    if origin not in config.ALLOWED_ORIGINS:
        raise HTTPException(403, "Petición no permitida.")


def current_user(request: Request, db: Session = Depends(get_db)) -> User | None:
    token = request.cookies.get(COOKIE)
    if not token or len(token) > 200:
        return None
    session = db.get(AuthSession, _hash(token))
    if session is None or session.expires_at <= utcnow():
        return None
    return db.get(User, session.user_id)


def require_user(user: User | None = Depends(current_user)) -> User:
    _require_enabled()
    if user is None:
        raise HTTPException(401, "Inicia sesión para usar tu espacio de archivos.")
    return user


def _public_user(user: User) -> dict:
    return {"email": user.email, "name": user.name}


def _file_json(record: StoredFile) -> dict:
    return {
        "id": record.id,
        "name": record.name,
        "mime": record.mime,
        "size": record.size,
        "tool": record.tool,
        "createdAt": record.created_at.isoformat() + "Z",
        "expiresAt": record.expires_at.isoformat() + "Z",
    }


# ---------- Sesión ----------


class GoogleLogin(BaseModel):
    credential: str = Field(min_length=20, max_length=5000)


@router.get("/auth/me")
def me(user: User | None = Depends(current_user)):
    enabled = config.accounts_enabled()
    return {
        "enabled": enabled,
        "googleClientId": config.GOOGLE_CLIENT_ID if enabled else None,
        "user": _public_user(user) if enabled and user else None,
    }


@router.post("/auth/google", dependencies=[Depends(_check_origin)])
def login_google(body: GoogleLogin, response: Response, db: Session = Depends(get_db)):
    _require_enabled()
    try:
        info = verify_google_credential(body.credential)
    except Exception:
        raise HTTPException(401, "No se pudo verificar el inicio de sesión con Google. Inténtalo de nuevo.") from None
    if info.get("iss") not in ("accounts.google.com", "https://accounts.google.com"):
        raise HTTPException(401, "Inicio de sesión no válido.")
    if not info.get("email") or not info.get("email_verified"):
        raise HTTPException(401, "Tu cuenta de Google no tiene un correo verificado.")

    email = str(info["email"])[:320]
    name = str(info.get("name") or "")[:200]
    user = db.scalar(select(User).where(User.google_sub == str(info["sub"])))
    if user is None:
        user = User(id=str(uuid.uuid4()), google_sub=str(info["sub"]), email=email, name=name)
        db.add(user)
    user.email = email
    user.name = name
    user.last_login_at = utcnow()
    db.flush()  # el usuario debe existir en la base de datos antes que su sesión (clave foránea)

    token = secrets.token_urlsafe(32)
    db.add(AuthSession(token_hash=_hash(token), user_id=user.id, expires_at=utcnow() + timedelta(days=config.SESSION_DAYS)))
    db.commit()

    response.set_cookie(
        COOKIE,
        token,
        max_age=config.SESSION_DAYS * 86400,
        httponly=True,  # JavaScript no puede leerla
        secure=config.COOKIE_SECURE,
        samesite="lax",
        path="/api",
    )
    return {"user": _public_user(user)}


@router.post("/auth/logout", dependencies=[Depends(_check_origin)])
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    token = request.cookies.get(COOKIE)
    if token:
        db.execute(delete(AuthSession).where(AuthSession.token_hash == _hash(token)))
        db.commit()
    response.delete_cookie(COOKIE, path="/api")
    return {"ok": True}


@router.delete("/auth/account", dependencies=[Depends(_check_origin)])
def delete_account(response: Response, user: User = Depends(require_user), db: Session = Depends(get_db)):
    """Borra la cuenta, todas sus sesiones y todos sus archivos."""
    storage.remove_all(db, user.id)
    db.execute(delete(AuthSession).where(AuthSession.user_id == user.id))
    db.delete(user)
    db.commit()
    response.delete_cookie(COOKIE, path="/api")
    return {"ok": True}


# ---------- Archivos ----------


def _storage_error(exc: storage.StorageError):
    return HTTPException(exc.status, str(exc))


@router.get("/files")
def list_files(user: User = Depends(require_user), db: Session = Depends(get_db)):
    records = db.scalars(
        select(StoredFile).where(StoredFile.user_id == user.id, StoredFile.expires_at > utcnow()).order_by(StoredFile.created_at.desc())
    )
    used, count = storage.usage(db, user.id)
    return {
        "files": [_file_json(r) for r in records],
        "used": used,
        "quota": config.USER_QUOTA_BYTES,
        "maxFiles": config.MAX_FILES_PER_USER,
        "ttlDays": config.FILE_TTL_DAYS,
    }


@router.post("/files", dependencies=[Depends(_check_origin)])
def save_file(
    file: UploadFile = File(...),
    tool: str = Form(""),
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    data = file.file.read(config.MAX_SAVE_BYTES + 1)
    try:
        record = storage.save(db, user.id, file.filename or "archivo", data, tool)
    except storage.StorageError as exc:
        raise _storage_error(exc) from None
    return _file_json(record)


@router.get("/files/{file_id}")
def download_file(file_id: str, user: User = Depends(require_user), db: Session = Depends(get_db)):
    try:
        record = storage.get_owned(db, user.id, file_id)
        data = storage.read(record)
    except storage.StorageError as exc:
        raise _storage_error(exc) from None
    ascii_name = record.name.encode("ascii", "replace").decode().replace("?", "_").replace('"', "_")
    return Response(
        data,
        media_type=record.mime,
        headers={
            # Siempre como descarga, nunca abierto en el navegador desde nuestro dominio
            "Content-Disposition": f"attachment; filename=\"{ascii_name}\"; filename*=UTF-8''{quote(record.name)}",
            "Content-Security-Policy": "default-src 'none'; sandbox",
        },
    )


@router.delete("/files/{file_id}", dependencies=[Depends(_check_origin)])
def delete_file(file_id: str, user: User = Depends(require_user), db: Session = Depends(get_db)):
    try:
        record = storage.get_owned(db, user.id, file_id)
    except storage.StorageError as exc:
        raise _storage_error(exc) from None
    storage.remove(db, record)
    return {"ok": True}


# ---------- Limpieza periódica ----------


def purge_now() -> int:
    with SessionLocal() as db:
        return storage.purge_expired(db)


def start_cleanup_thread(interval_seconds: int = 3600) -> None:
    """Cada hora borra los archivos caducados (además del script scripts/purge_expired.py para cron)."""

    def loop():
        while True:
            try:
                purge_now()
            except Exception:  # noqa: BLE001 — la limpieza nunca debe tumbar el servidor
                pass
            time.sleep(interval_seconds)

    threading.Thread(target=loop, name="purge-expired", daemon=True).start()
