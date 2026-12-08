"""Convertir documentos de Office (Word, Excel, PowerPoint) a PDF con LibreOffice.

Medidas de seguridad:
- Solo se aceptan formatos conocidos y se comprueba su contenido real (no solo la extensión).
- Los archivos con macros (.docm, .xlsm, .pptm) no se aceptan y, además, LibreOffice
  se arranca con las macros desactivadas por completo.
- Cada conversión usa una carpeta temporal y un perfil de LibreOffice nuevos, que se
  borran al terminar. Si tarda demasiado, se detiene el proceso.
"""

import io
import os
import shutil
import signal
import subprocess
import tempfile
import zipfile
from pathlib import Path

from .pdf_common import PdfInputError, looks_like_pdf


class OfficeInputError(PdfInputError):
    """El documento del usuario no es válido (se muestra el mensaje en la web)."""


class OfficeUnavailableError(RuntimeError):
    """LibreOffice no está instalado o no responde en el servidor."""


FORMATS = {
    "word": {"docx", "doc", "odt", "rtf"},
    "excel": {"xlsx", "xls", "ods"},
    "powerpoint": {"pptx", "ppt", "odp"},
}
KIND_LABEL = {"word": "Word", "excel": "Excel", "powerpoint": "PowerPoint"}

OOXML_MAIN_PART = {"docx": "word/document.xml", "xlsx": "xl/workbook.xml", "pptx": "ppt/presentation.xml"}
ODF_MIMETYPE = {
    "odt": b"application/vnd.oasis.opendocument.text",
    "ods": b"application/vnd.oasis.opendocument.spreadsheet",
    "odp": b"application/vnd.oasis.opendocument.presentation",
}
OLE_MAGIC = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"  # formato binario antiguo (.doc, .xls, .ppt)

# Protección contra "bombas zip": archivos pequeños que se descomprimen en gigas
MAX_UNCOMPRESSED = 600 * 1024 * 1024
MAX_ZIP_ENTRIES = 20_000

TIMEOUT_SECONDS = int(os.getenv("OFFICE_TIMEOUT_SECONDS", "120"))

# Perfil de LibreOffice: macros desactivadas y nivel de seguridad máximo
_PROFILE_SETTINGS = """<?xml version="1.0" encoding="UTF-8"?>
<oor:items xmlns:oor="http://openoffice.org/2001/registry" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<item oor:path="/org.openoffice.Office.Common/Security/Scripting"><prop oor:name="MacroSecurityLevel" oor:op="fuse"><value>3</value></prop></item>
<item oor:path="/org.openoffice.Office.Common/Security/Scripting"><prop oor:name="DisableMacrosExecution" oor:op="fuse"><value>true</value></prop></item>
</oor:items>
"""

_INVALID = "El archivo no es un documento de {label} válido, está dañado o está protegido con contraseña."


def _extension(filename: str) -> str:
    return Path(filename or "").suffix.lower().lstrip(".")


def detect_format(data: bytes, filename: str, kind: str) -> str:
    """Comprueba que el archivo sea del tipo indicado y devuelve su extensión real."""
    label = KIND_LABEL[kind]
    ext = _extension(filename)
    allowed = FORMATS[kind]
    if ext not in allowed:
        names = ", ".join(f".{e}" for e in sorted(allowed))
        raise OfficeInputError(f"Formato no admitido. Para {label} se aceptan: {names}.")
    if not data:
        raise OfficeInputError("El archivo está vacío.")

    if ext in OOXML_MAIN_PART or ext in ODF_MIMETYPE:
        try:
            with zipfile.ZipFile(io.BytesIO(data)) as archive:
                entries = archive.infolist()
                if len(entries) > MAX_ZIP_ENTRIES or sum(e.file_size for e in entries) > MAX_UNCOMPRESSED:
                    raise OfficeInputError("El documento es demasiado complejo para convertirlo.")
                names = {e.filename for e in entries}
                if ext in OOXML_MAIN_PART:
                    ok = OOXML_MAIN_PART[ext] in names
                else:
                    ok = "mimetype" in names and archive.read("mimetype").strip() == ODF_MIMETYPE[ext]
        except zipfile.BadZipFile:
            ok = False  # los .docx con contraseña no son ZIP, sino un contenedor cifrado
        if not ok:
            raise OfficeInputError(_INVALID.format(label=label))
    elif ext in ("doc", "xls", "ppt"):
        if not data.startswith(OLE_MAGIC):
            raise OfficeInputError(_INVALID.format(label=label))
    elif ext == "rtf":
        if not data.lstrip()[:5] == b"{\\rtf":
            raise OfficeInputError(_INVALID.format(label=label))
    return ext


def find_soffice() -> str | None:
    """Ruta del programa de LibreOffice (variable SOFFICE_PATH, PATH o ruta típica de Windows)."""
    configured = os.getenv("SOFFICE_PATH")
    if configured:
        return configured if Path(configured).exists() else None
    for name in ("soffice", "libreoffice"):
        found = shutil.which(name)
        if found:
            return found
    for candidate in (r"C:\Program Files\LibreOffice\program\soffice.exe", r"C:\Program Files (x86)\LibreOffice\program\soffice.exe"):
        if Path(candidate).exists():
            return candidate
    return None


def _kill_tree(process: subprocess.Popen) -> None:
    """Detiene LibreOffice y los procesos que haya creado."""
    try:
        if os.name == "nt":
            subprocess.run(["taskkill", "/T", "/F", "/PID", str(process.pid)], capture_output=True, check=False)
        else:
            os.killpg(process.pid, signal.SIGKILL)
    except (ProcessLookupError, OSError):
        pass


def convert_to_pdf(data: bytes, filename: str, kind: str) -> bytes:
    """Convierte un documento de Office a PDF y devuelve los bytes del PDF."""
    ext = detect_format(data, filename, kind)
    soffice = find_soffice()
    if not soffice:
        raise OfficeUnavailableError("LibreOffice no está instalado")

    with tempfile.TemporaryDirectory(prefix="mto-office-") as tmp:
        tmp_path = Path(tmp)
        profile = tmp_path / "profile"
        (profile / "user").mkdir(parents=True)
        (profile / "user" / "registrymodifications.xcu").write_text(_PROFILE_SETTINGS, encoding="utf-8")
        source = tmp_path / f"documento.{ext}"  # nombre fijo: nunca usamos el nombre del usuario en disco
        source.write_bytes(data)
        out_dir = tmp_path / "out"
        out_dir.mkdir()

        command = [
            soffice,
            f"-env:UserInstallation={profile.as_uri()}",
            "--headless",
            "--invisible",
            "--nologo",
            "--norestore",
            "--nodefault",
            "--nolockcheck",
            "--convert-to",
            "pdf",
            "--outdir",
            str(out_dir),
            str(source),
        ]
        process = subprocess.Popen(
            command,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            stdin=subprocess.DEVNULL,
            start_new_session=os.name != "nt",
        )
        try:
            process.wait(timeout=TIMEOUT_SECONDS)
        except subprocess.TimeoutExpired as exc:
            _kill_tree(process)
            process.wait()
            raise OfficeInputError("El documento tardó demasiado en convertirse. Prueba con uno más pequeño.") from exc

        result = out_dir / "documento.pdf"
        if not result.exists():
            raise OfficeInputError(_INVALID.format(label=KIND_LABEL[kind]))
        pdf = result.read_bytes()
        if not looks_like_pdf(pdf):
            raise OfficeInputError(_INVALID.format(label=KIND_LABEL[kind]))
        return pdf
