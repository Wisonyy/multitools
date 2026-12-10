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
.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000 --env-file .env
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
| GET    | `/api/translate/languages` | Idiomas disponibles según los modelos instalados        |
| POST   | `/api/translate`     | JSON `{source, target, texts: [...]}` → `{texts: [...]}`      |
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

## Traducción (Traducir PDF)

La traducción se hace en el propio servidor con los modelos abiertos de Argos Translate
(basados en OPUS-MT, licencia CC BY 4.0: hay que citarlos, ya se hace en la página de la herramienta).
Los modelos no se suben a Git; se descargan con:

```powershell
.venv\Scripts\python scripts\download_models.py           # todos (≈ 1,1 GB)
.venv\Scripts\python scripts\download_models.py en_es es_en  # solo algunos pares
```

Idiomas: español, inglés, francés, portugués, alemán e italiano. Entre dos idiomas sin modelo
directo se traduce pasando por el inglés. Cada modelo cargado ocupa entre 150 y 400 MB de RAM
(`TRANSLATE_MAX_MODELS` limita cuántos se mantienen cargados).

## Cuentas de usuario y «Guardar en mi cuenta»

Inicio de sesión **solo con Google** y archivos guardados **cifrados durante 5 días**. Si faltan
`GOOGLE_CLIENT_ID` o `FILES_KEY`, las cuentas quedan desactivadas y la web no muestra nada de esto.

### 1. Crear el ID de cliente de Google (lo haces tú, una vez)
1. En [Google Cloud Console](https://console.cloud.google.com/) crea un proyecto.
2. «Pantalla de consentimiento de OAuth»: tipo *Externo*, nombre de la app, correo de soporte,
   y los enlaces a `/privacidad` y `/terminos` de tu dominio. Ámbitos: solo `email`, `profile` y `openid`.
3. «Credenciales» → «Crear credenciales» → «ID de cliente de OAuth» → *Aplicación web*.
   En «Orígenes de JavaScript autorizados» añade `https://tudominio.com` (y `http://localhost:5173` para pruebas).
4. Copia el ID (termina en `.apps.googleusercontent.com`) en `GOOGLE_CLIENT_ID`. No hace falta el «secreto».

### 2. Base de datos MySQL/MariaDB en el VPS
En phpMyAdmin (o por consola) crea una base de datos y un usuario solo para ella:
```sql
CREATE DATABASE multitools CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'multitools'@'localhost' IDENTIFIED BY 'una-clave-larga';
GRANT ALL PRIVILEGES ON multitools.* TO 'multitools'@'localhost';
```
y pon en `.env`: `DATABASE_URL=mysql+pymysql://multitools:una-clave-larga@127.0.0.1:3306/multitools?charset=utf8mb4`.
Las tablas (`users`, `sessions`, `files`) se crean solas al arrancar. En desarrollo, sin `DATABASE_URL`,
se usa SQLite en `backend/data/app.db`.

### 3. Clave de cifrado de los archivos
```
python -c "import os,base64;print(base64.b64encode(os.urandom(32)).decode())"
```
Ponla en `FILES_KEY` y **guárdala en un lugar seguro**: sin ella no se pueden leer los archivos guardados.

### 4. Borrado automático
El servidor borra cada hora los archivos caducados. Como segunda garantía, en el VPS añade a cron:
```
0 * * * * cd /ruta/backend && .venv/bin/python -m scripts.purge_expired
```

### 5. Mismo dominio para la web y la API
La cookie de sesión (`mt_session`, HttpOnly, Secure, SameSite=Lax, solo para `/api`) funciona cuando la web y la
API están en el mismo dominio: en el VPS, nginx debe servir la web y reenviar `/api` a uvicorn, y `VITE_API_URL`
debe quedar vacío. `ALLOWED_ORIGINS` debe contener la URL de la web (se usa también contra ataques CSRF).

### Qué se guarda y cómo se protege
- De Google solo: identificador de cuenta, correo y nombre. Nunca contraseñas.
- Sesión: token aleatorio en cookie HttpOnly; en la base de datos solo su hash SHA-256. Caduca a los 7 días.
- Archivos: solo los que el usuario guarda a mano. Tipos permitidos (PDF, Word, Excel, PowerPoint, imágenes,
  TXT, ZIP) comprobados por su contenido; máx. 50 MB cada uno y 200 MB por usuario; cifrados con AES-256-GCM;
  se descargan siempre como adjunto; nunca se abren ni ejecutan.
- Rutas: `GET /api/auth/me`, `POST /api/auth/google`, `POST /api/auth/logout`, `DELETE /api/auth/account`,
  `GET/POST /api/files`, `GET/DELETE /api/files/{id}`.
