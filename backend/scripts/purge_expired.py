"""Borra los archivos guardados que ya caducaron. Para programarlo con cron en el VPS, por ejemplo cada hora:

    0 * * * * cd /ruta/backend && .venv/bin/python -m scripts.purge_expired

(El servidor también lo hace solo cada hora; esto es una segunda garantía.)
"""

from app import config
from app.accounts import purge_now
from app.db import init_db

if __name__ == "__main__":
    if not config.accounts_enabled():
        print("Las cuentas no están configuradas (GOOGLE_CLIENT_ID y FILES_KEY): nada que borrar.")
    else:
        init_db()
        print(f"Archivos caducados borrados: {purge_now()}")
