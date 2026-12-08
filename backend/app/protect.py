"""Proteger PDF con contraseña (cifrado AES de 256 bits, el más seguro del estándar PDF)."""

import secrets

import pikepdf

from .pdf_common import PdfInputError, open_pdf, save_to_bytes

MIN_PASSWORD = 4
MAX_PASSWORD = 128


def validate_password(password: str) -> None:
    if len(password) < MIN_PASSWORD:
        raise PdfInputError(f"La contraseña debe tener al menos {MIN_PASSWORD} caracteres.")
    if len(password) > MAX_PASSWORD:
        raise PdfInputError(f"La contraseña no puede superar {MAX_PASSWORD} caracteres.")


def protect_pdf(data: bytes, password: str, *, allow_print: bool = True, allow_copy: bool = False) -> bytes:
    """Cifra el PDF: hará falta `password` para abrirlo.

    Además se guardan permisos (imprimir, copiar texto). La contraseña de
    propietario, que permitiría quitar esas restricciones, se genera al azar
    y no se guarda en ningún sitio.
    """
    validate_password(password)
    permissions = pikepdf.Permissions(
        accessibility=True,
        extract=allow_copy,
        print_lowres=allow_print,
        print_highres=allow_print,
        modify_annotation=False,
        modify_assembly=False,
        modify_form=False,
        modify_other=False,
    )
    encryption = pikepdf.Encryption(owner=secrets.token_urlsafe(32), user=password, R=6, allow=permissions)
    with open_pdf(data) as pdf:
        return save_to_bytes(pdf, encryption=encryption)
