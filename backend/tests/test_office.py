import io
import zipfile

import pikepdf
import pytest
from docx import Document
from fastapi.testclient import TestClient
from openpyxl import Workbook
from pptx import Presentation

from app.main import app
from app.office import OfficeInputError, convert_to_pdf, detect_format, find_soffice

client = TestClient(app)
needs_libreoffice = pytest.mark.skipif(find_soffice() is None, reason="LibreOffice no está instalado")


def make_docx(paragraphs=("Hola mundo",)) -> bytes:
    doc = Document()
    doc.add_heading("Informe de prueba", level=1)
    for text in paragraphs:
        doc.add_paragraph(text)
    out = io.BytesIO()
    doc.save(out)
    return out.getvalue()


def make_xlsx() -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.append(["Producto", "Precio"])
    ws.append(["Café", 2.5])
    wb.create_sheet("Segunda").append(["Otra hoja"])
    out = io.BytesIO()
    wb.save(out)
    return out.getvalue()


def make_pptx(slides=3) -> bytes:
    prs = Presentation()
    for i in range(slides):
        slide = prs.slides.add_slide(prs.slide_layouts[1])
        slide.shapes.title.text = f"Diapositiva {i + 1}"
    out = io.BytesIO()
    prs.save(out)
    return out.getvalue()


def pdf_text_pages(data: bytes) -> int:
    with pikepdf.open(io.BytesIO(data)) as pdf:
        return len(pdf.pages)


# ---------- Validación (no necesita LibreOffice) ----------

def test_detecta_formatos_validos():
    assert detect_format(make_docx(), "a.docx", "word") == "docx"
    assert detect_format(make_xlsx(), "a.XLSX", "excel") == "xlsx"
    assert detect_format(make_pptx(1), "a.pptx", "powerpoint") == "pptx"
    assert detect_format(b"{\\rtf1 hola}", "a.rtf", "word") == "rtf"


@pytest.mark.parametrize(
    "data,name,kind,expected",
    [
        (b"MZ ejecutable", "virus.docx", "word", "no es un documento"),
        (make_xlsx(), "hoja.docx", "word", "no es un documento"),  # extensión que no corresponde
        (make_docx(), "macro.docm", "word", "Formato no admitido"),  # con macros: no se acepta
        (make_docx(), "a.exe", "word", "Formato no admitido"),
        (make_docx(), "a.docx", "excel", "Formato no admitido"),
        (b"", "a.docx", "word", "vacío"),
        (b"no ole", "viejo.doc", "word", "no es un documento"),
    ],
)
def test_rechaza_archivos_no_validos(data, name, kind, expected):
    with pytest.raises(OfficeInputError, match=expected):
        detect_format(data, name, kind)


def test_rechaza_bombas_zip(monkeypatch):
    import app.office as office

    monkeypatch.setattr(office, "MAX_UNCOMPRESSED", 1000)
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("word/document.xml", "0" * 100_000)
    with pytest.raises(OfficeInputError, match="complejo"):
        detect_format(buffer.getvalue(), "bomba.docx", "word")


def test_api_tipo_invalido():
    r = client.post("/api/office/to-pdf", files={"file": ("a.docx", make_docx(), "application/octet-stream")}, data={"kind": "video"})
    assert r.status_code == 422


def test_api_sin_libreoffice_responde_503(monkeypatch):
    import app.office as office

    monkeypatch.setattr(office, "find_soffice", lambda: None)
    r = client.post("/api/office/to-pdf", files={"file": ("a.docx", make_docx(), "application/octet-stream")}, data={"kind": "word"})
    assert r.status_code == 503
    assert "no está disponible" in r.json()["detail"]


# ---------- Conversión real con LibreOffice ----------

@needs_libreoffice
def test_word_a_pdf():
    pdf = convert_to_pdf(make_docx(["Párrafo con tildes: canción, año"]), "informe.docx", "word")
    assert pdf.startswith(b"%PDF-")
    assert pdf_text_pages(pdf) == 1


@needs_libreoffice
def test_excel_a_pdf_incluye_todas_las_hojas():
    pdf = convert_to_pdf(make_xlsx(), "precios.xlsx", "excel")
    assert pdf_text_pages(pdf) == 2


@needs_libreoffice
def test_powerpoint_a_pdf_una_pagina_por_diapositiva():
    pdf = convert_to_pdf(make_pptx(3), "charla.pptx", "powerpoint")
    assert pdf_text_pages(pdf) == 3


@needs_libreoffice
def test_api_word_a_pdf():
    r = client.post("/api/office/to-pdf", files={"file": ("carta.docx", make_docx(), "application/octet-stream")}, data={"kind": "word"})
    assert r.status_code == 200
    assert r.headers["content-type"] == "application/pdf"
    assert r.content.startswith(b"%PDF-")


@needs_libreoffice
def test_api_documento_falso_responde_400():
    r = client.post("/api/office/to-pdf", files={"file": ("falso.pptx", b"PK\x03\x04 roto", "application/octet-stream")}, data={"kind": "powerpoint"})
    assert r.status_code == 400
