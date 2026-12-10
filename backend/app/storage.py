"""Archivos guardados por los usuarios: validación, cifrado en disco, cuota y borrado a los 5 días.

Seguridad:
- Solo se aceptan tipos de archivo conocidos y se comprueba su contenido real (no solo la extensión).
- Nunca se ejecutan ni se abren: se guardan cifrados (AES-256-GCM) y se devuelven tal cual como descarga.
- El nombre en disco es un identificador aleatorio; el nombre original solo se guarda como texto.
"""

import base64
import os
import re
import time
import unicodedata
import uuid
from datetime import timedelta

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from . import config
from .db import AuthSession, StoredFile, utcnow


class StorageError(ValueError):
    """Error que se puede mostrar al usuario."""

    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


def _is_text(data: bytes) -> bool:
    try:
        data.decode("utf-8")
    except UnicodeDecodeError:
        return False
    return b"\x00" not in data


def _zip(data: bytes) -> bool:
    return data.startswith(b"PK\x03\x04") or data.startswith(b"PK\x05\x06")


# extensión → (tipo MIME, comprobación del contenido)
ALLOWED = {
    "pdf": ("application/pdf", lambda d: d.startswith(b"%PDF-")),
    "png": ("image/png", lambda d: d.startswith(b"\x89PNG\r\n\x1a\n")),
    "jpg": ("image/jpeg", lambda d: d.startswith(b"\xff\xd8\xff")),
    "jpeg": ("image/jpeg", lambda d: d.startswith(b"\xff\xd8\xff")),
    "webp": ("image/webp", lambda d: d[:4] == b"RIFF" and d[8:12] == b"WEBP"),
    "txt": ("text/plain; charset=utf-8", _is_text),
    "zip": ("application/zip", _zip),
    "docx": ("application/vnd.openxmlformats-officedocument.wordprocessingml.document", _zip),
    "xlsx": ("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", _zip),
    "pptx": ("application/vnd.openxmlformats-officedocument.presentationml.presentation", _zip),
}


def safe_name(name: str) -> str:
    """Nombre seguro para mostrar y descargar: sin rutas, sin caracteres de control, máx. 120 caracteres."""
    name = unicodedata.normalize("NFC", name or "")
    name = re.split(r"[\\/]", name)[-1]
    name = "".join(c for c in name if unicodedata.category(c)[0] != "C")
    name = re.sub(r'[<>:"|?*]', "_", name).strip(" .")
    if "." in name:
        stem, ext = name.rsplit(".", 1)
        name = f"{stem[:110].strip() or 'archivo'}.{ext[:10]}"
    return name[:120] or "archivo"


def validate(name: str, data: bytes) -> tuple[str, str]:
    """Devuelve (nombre seguro, tipo MIME) o lanza StorageError."""
    if not data:
        raise StorageError("El archivo está vacío.")
    if len(data) > config.MAX_SAVE_BYTES:
        raise StorageError(f"El archivo supera el máximo de {config.MAX_SAVE_BYTES // config.MB} MB.", 413)
    clean = safe_name(name)
    ext = clean.rsplit(".", 1)[-1].lower() if "." in clean else ""
    if ext not in ALLOWED:
        raise StorageError("Ese tipo de archivo no se puede guardar. Se admiten PDF, Word, Excel, PowerPoint, imágenes, TXT y ZIP.")
    mime, check = ALLOWED[ext]
    if not check(data):
        raise StorageError("El contenido del archivo no corresponde a su extensión.")
    return clean, mime


# ---------- Cifrado ----------


def _key() -> bytes:
    key = base64.b64decode(config.FILES_KEY)
    if len(key) != 32:
        raise RuntimeError("FILES_KEY debe tener 32 bytes en base64.")
    return key


def _path(file_id: str):
    return config.FILES_DIR / f"{uuid.UUID(file_id)}.bin"  # uuid.UUID impide rutas manipuladas


def _encrypt(file_id: str, data: bytes) -> bytes:
    nonce = os.urandom(12)
    # El id va como dato asociado: un archivo cifrado no se puede «mover» a otro registro.
    return nonce + AESGCM(_key()).encrypt(nonce, data, file_id.encode())


def _decrypt(file_id: str, blob: bytes) -> bytes:
    return AESGCM(_key()).decrypt(blob[:12], blob[12:], file_id.encode())


# ---------- Operaciones ----------


def usage(db: Session, user_id: str) -> tuple[int, int]:
    """(bytes usados, número de archivos) del usuario, sin contar los caducados."""
    used, count = db.execute(
        select(func.coalesce(func.sum(StoredFile.size), 0), func.count(StoredFile.id)).where(
            StoredFile.user_id == user_id, StoredFile.expires_at > utcnow()
        )
    ).one()
    return int(used), int(count)


def save(db: Session, user_id: str, name: str, data: bytes, tool: str = "") -> StoredFile:
    clean, mime = validate(name, data)
    used, count = usage(db, user_id)
    if count >= config.MAX_FILES_PER_USER:
        raise StorageError(f"Ya tienes {count} archivos guardados. Borra alguno para guardar más.", 409)
    if used + len(data) > config.USER_QUOTA_BYTES:
        raise StorageError(f"No queda espacio en tu cuenta (máximo {config.USER_QUOTA_BYTES // config.MB} MB). Borra algún archivo.", 409)

    file_id = str(uuid.uuid4())
    config.FILES_DIR.mkdir(parents=True, exist_ok=True)
    path = _path(file_id)
    tmp = path.with_suffix(".tmp")
    tmp.write_bytes(_encrypt(file_id, data))
    os.replace(tmp, path)

    now = utcnow()
    record = StoredFile(
        id=file_id,
        user_id=user_id,
        name=clean,
        mime=mime,
        size=len(data),
        tool=re.sub(r"[^a-z0-9-]", "", (tool or "").lower())[:80],
        created_at=now,
        expires_at=now + timedelta(days=config.FILE_TTL_DAYS),
    )
    db.add(record)
    try:
        db.commit()
    except Exception:
        path.unlink(missing_ok=True)
        raise
    return record


def get_owned(db: Session, user_id: str, file_id: str) -> StoredFile:
    """Archivo del usuario (los de otros usuarios no existen para él)."""
    try:
        uuid.UUID(file_id)
    except ValueError:
        raise StorageError("Archivo no encontrado.", 404) from None
    record = db.get(StoredFile, file_id)
    if record is None or record.user_id != user_id or record.expires_at <= utcnow():
        raise StorageError("Archivo no encontrado o ya caducado.", 404)
    return record


def read(record: StoredFile) -> bytes:
    try:
        return _decrypt(record.id, _path(record.id).read_bytes())
    except FileNotFoundError:
        raise StorageError("Archivo no encontrado.", 404) from None


def remove(db: Session, record: StoredFile) -> None:
    _path(record.id).unlink(missing_ok=True)
    db.delete(record)
    db.commit()


def remove_all(db: Session, user_id: str) -> None:
    for record in db.scalars(select(StoredFile).where(StoredFile.user_id == user_id)):
        _path(record.id).unlink(missing_ok=True)
    db.execute(delete(StoredFile).where(StoredFile.user_id == user_id))
    db.commit()


def purge_expired(db: Session) -> int:
    """Borra archivos caducados (registro y disco), sesiones caducadas y restos sin registro."""
    now = utcnow()
    expired = list(db.scalars(select(StoredFile).where(StoredFile.expires_at <= now)))
    for record in expired:
        _path(record.id).unlink(missing_ok=True)
    db.execute(delete(StoredFile).where(StoredFile.expires_at <= now))
    db.execute(delete(AuthSession).where(AuthSession.expires_at <= now))
    db.commit()

    # Archivos en disco sin registro (p. ej. un corte de luz a mitad de guardado), con más de 1 día
    if config.FILES_DIR.exists():
        known = set(db.scalars(select(StoredFile.id)))
        for path in config.FILES_DIR.iterdir():
            if path.stem not in known and time.time() - path.stat().st_mtime > 86400:
                path.unlink(missing_ok=True)
    return len(expired)
