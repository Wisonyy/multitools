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
