"""Configuración del backend, leída de variables de entorno (con valores seguros por defecto)."""

import os

MB = 1024 * 1024

# Orígenes (webs) que pueden llamar a la API. En producción: la URL de Vercel.
ALLOWED_ORIGINS = [
    o.strip()
    for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if o.strip()
]

# Tamaño máximo de cada PDF subido.
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_MB", "100")) * MB

# Cuántos PDF se procesan a la vez como máximo (protege la memoria del servidor).
MAX_CONCURRENT_JOBS = int(os.getenv("MAX_CONCURRENT_JOBS", "2"))

# ---------- Cuentas de usuario y archivos guardados ----------
from pathlib import Path  # noqa: E402

_BASE = Path(__file__).resolve().parent.parent
_DATA = _BASE / "data"

# Base de datos. En producción, MySQL/MariaDB:
#   mysql+pymysql://usuario:clave@127.0.0.1:3306/multitools?charset=utf8mb4
# En desarrollo, si no se indica, se usa un archivo SQLite local.
DATABASE_URL = os.getenv("DATABASE_URL") or f"sqlite:///{(_DATA / 'app.db').as_posix()}"

# ID de cliente OAuth de Google (Google Cloud Console → Credenciales). Sin él, las cuentas están desactivadas.
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "").strip()

# Clave para cifrar los archivos guardados: 32 bytes en base64.
# Generar con: python -c "import os,base64;print(base64.b64encode(os.urandom(32)).decode())"
FILES_KEY = os.getenv("FILES_KEY", "").strip()
FILES_DIR = Path(os.getenv("FILES_DIR") or (_DATA / "files"))

FILE_TTL_DAYS = int(os.getenv("FILE_TTL_DAYS", "5"))  # los archivos se borran solos pasado este plazo
USER_QUOTA_BYTES = int(os.getenv("USER_QUOTA_MB", "200")) * MB  # espacio máximo por usuario
MAX_SAVE_BYTES = int(os.getenv("MAX_SAVE_MB", "50")) * MB  # tamaño máximo de cada archivo guardado
MAX_FILES_PER_USER = int(os.getenv("MAX_FILES_PER_USER", "100"))
SESSION_DAYS = int(os.getenv("SESSION_DAYS", "7"))
# Cookie de sesión solo por HTTPS. Los navegadores lo aceptan también en http://localhost.
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "1") != "0"


def accounts_enabled() -> bool:
    return bool(GOOGLE_CLIENT_ID and FILES_KEY)
