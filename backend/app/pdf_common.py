"""Utilidades comunes: validar y abrir PDF de forma segura.

Los PDF se procesan siempre en memoria: no se guardan en disco ni se ejecutan.
"""

import io

import pikepdf


class PdfInputError(ValueError):
    """Error causado por el archivo del usuario (se muestra tal cual en la web)."""


def looks_like_pdf(data: bytes) -> bool:
    """Comprueba la firma %PDF- en el primer KB (no nos fiamos de la extensión)."""
    return b"%PDF-" in data[:1024]


def open_pdf(data: bytes, *, allow_encrypted: bool = False) -> pikepdf.Pdf:
    """Abre un PDF desde bytes y traduce los fallos a mensajes comprensibles."""
    if not data:
        raise PdfInputError("El archivo está vacío.")
    if not looks_like_pdf(data):
        raise PdfInputError("El archivo no es un PDF válido.")
    try:
        pdf = pikepdf.open(io.BytesIO(data))
    except pikepdf.PasswordError as exc:
        raise PdfInputError("El PDF está protegido con contraseña. Quítale la protección antes de usarlo.") from exc
    except pikepdf.PdfError as exc:
        raise PdfInputError("El PDF está dañado o no se puede leer.") from exc
    if pdf.is_encrypted and not allow_encrypted:
        pdf.close()
        raise PdfInputError("El PDF ya tiene protección o restricciones. Quítalas antes de usarlo.")
    if len(pdf.pages) == 0:
        pdf.close()
        raise PdfInputError("El PDF no tiene páginas.")
    return pdf


def save_to_bytes(pdf: pikepdf.Pdf, **options) -> bytes:
    out = io.BytesIO()
    pdf.save(out, **options)
    return out.getvalue()
