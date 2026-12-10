"""Configuración de los tests: base de datos y carpeta de archivos temporales, cuentas activadas."""

import base64
import os
import tempfile
from pathlib import Path

_tmp = Path(tempfile.mkdtemp(prefix="mt-tests-"))
os.environ.setdefault("DATABASE_URL", f"sqlite:///{(_tmp / 'test.db').as_posix()}")
os.environ.setdefault("FILES_DIR", str(_tmp / "files"))
os.environ.setdefault("GOOGLE_CLIENT_ID", "test-client.apps.googleusercontent.com")
os.environ.setdefault("FILES_KEY", base64.b64encode(os.urandom(32)).decode())
