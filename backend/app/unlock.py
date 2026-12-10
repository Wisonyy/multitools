"""Quitar la protección de un PDF del que el usuario conoce la contraseña.

No se intenta adivinar contraseñas: si el PDF pide una para abrirse y la que se
envía no es correcta, se devuelve un error. Cada petición hace un único intento.
"""

import io

import pikepdf

from .pdf_common import PdfInputError, looks_like_pdf, save_to_bytes

MAX_PASSWORD = 128


def unlock_pdf(data: bytes, password: str = "") -> bytes:
    """Devuelve el PDF sin cifrado ni restricciones (imprimir, copiar, editar)."""
    if not data:
        raise PdfInputError("El archivo está vacío.")
    if not looks_like_pdf(data):
        raise PdfInputError("El archivo no es un PDF válido.")
    if len(password) > MAX_PASSWORD:
        raise PdfInputError(f"La contraseña no puede superar {MAX_PASSWORD} caracteres.")
    try:
        pdf = pikepdf.open(io.BytesIO(data), password=password)
    except pikepdf.PasswordError as exc:
        message = "La contraseña no es correcta." if password else "Este PDF necesita contraseña para abrirse. Escríbela para quitar la protección."
        raise PdfInputError(message) from exc
    except pikepdf.PdfError as exc:
        raise PdfInputError("El PDF está dañado o no se puede leer.") from exc
    with pdf:
        if not pdf.is_encrypted:
            raise PdfInputError("Este PDF no tiene contraseña ni restricciones: no hace falta desbloquearlo.")
        if len(pdf.pages) == 0:
            raise PdfInputError("El PDF no tiene páginas.")
        return save_to_bytes(pdf, encryption=False)
