# Backend – MultiTools Online

API en **Python + FastAPI** para las herramientas que necesitan servidor:
**Comprimir PDF**, **Proteger PDF** y **Word / Excel / PowerPoint a PDF**.
El resto de herramientas funcionan solo en el navegador.

Las conversiones de Office necesitan **LibreOffice** instalado
(Windows: `winget install TheDocumentFoundation.LibreOffice`; en el servidor Linux se instala con el sistema).
Sin LibreOffice, esas rutas responden «no disponible» y el resto sigue funcionando.

## Ejecutar en tu equipo (Windows)

La primera vez, crea el entorno virtual e instala las dependencias:

```powershell
cd backend
py -m venv .venv
.venv\Scripts\python -m pip install -r requirements-dev.txt
```

Para arrancar la API (déjala abierta en una terminal):

```powershell
cd backend
.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

Con el frontend en marcha (`npm run dev`), Vite reenvía las llamadas a `/api` al puerto 8000.
Comprueba que funciona en http://localhost:8000/api/health

## Pruebas y seguridad

```powershell
.venv\Scripts\python -m pytest                     # pruebas automáticas
.venv\Scripts\python -m pip_audit -r requirements.txt   # busca vulnerabilidades conocidas
```

## Rutas

| Método | Ruta                 | Qué hace                                                      |
|--------|----------------------|---------------------------------------------------------------|
| GET    | `/api/health`        | Comprueba que la API está viva                                |
| POST   | `/api/pdf/compress`  | `file` + `level` (`baja`, `recomendada`, `maxima`) → PDF      |
| POST   | `/api/pdf/protect`   | `file` + `password` (+ `allow_print`, `allow_copy`) → PDF     |
| POST   | `/api/pdf/unlock`    | `file` + `password` (vacía si solo tiene restricciones) → PDF |
| POST   | `/api/office/to-pdf` | `file` + `kind` (`word`, `excel`, `powerpoint`) → PDF         |

## Seguridad y privacidad
- Los PDF se procesan **en memoria** y se descartan al responder: no se guardan en disco ni en base de datos.
- No se registran ni el contenido de los archivos ni las contraseñas.
- Se comprueba la firma real `%PDF-` (no la extensión) y el tamaño máximo (100 MB) antes de procesar.
- Como mucho 2 PDF a la vez (`MAX_CONCURRENT_JOBS`) para no agotar la memoria.
- CORS: solo las webs de `ALLOWED_ORIGINS` pueden llamar a la API.
- Sin páginas públicas de documentación (`/docs` desactivado).
- La protección usa cifrado **AES-256** (pikepdf/qpdf).
- Office → PDF: se comprueba el contenido real de cada formato (y se rechazan las «bombas zip»),
  no se aceptan archivos con macros y LibreOffice arranca con las macros desactivadas, un perfil
  nuevo y una carpeta temporal que se borran al terminar. Cada conversión tiene un tiempo máximo
  (`OFFICE_TIMEOUT_SECONDS`) y, si se supera, se detiene el proceso.

## Configuración (variables de entorno)
Ver `.env.example`. En producción, `ALLOWED_ORIGINS` debe ser la URL pública del frontend.

## Estructura
```
backend/
  app/
    main.py        Rutas, límites y cabeceras de seguridad
    config.py      Variables de entorno
    pdf_common.py  Validar y abrir PDF
    compress.py    Comprimir
    protect.py     Proteger con contraseña
    office.py      Word, Excel y PowerPoint a PDF (LibreOffice)
  tests/           Pruebas con pytest
```
