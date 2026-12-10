import io

import pikepdf
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.pdf_common import PdfInputError
from app.unlock import unlock_pdf

client = TestClient(app)


def make_pdf(encryption=None) -> bytes:
    pdf = pikepdf.new()
    pdf.add_blank_page()
    pdf.add_blank_page()
    out = io.BytesIO()
    pdf.save(out, **({"encryption": encryption} if encryption else {}))
    return out.getvalue()


def opens_without_password(data: bytes) -> bool:
    with pikepdf.open(io.BytesIO(data)) as pdf:
        return not pdf.is_encrypted and len(pdf.pages) == 2


def test_quita_la_contrasena_si_es_correcta():
    data = make_pdf(pikepdf.Encryption(owner="dueño", user="abrir123", R=6))
    assert opens_without_password(unlock_pdf(data, "abrir123"))


def test_contrasena_incorrecta_o_ausente():
    data = make_pdf(pikepdf.Encryption(owner="dueño", user="abrir123", R=6))
    with pytest.raises(PdfInputError, match="no es correcta"):
        unlock_pdf(data, "otra")
    with pytest.raises(PdfInputError, match="necesita contraseña"):
        unlock_pdf(data, "")


def test_quita_restricciones_de_pdf_que_se_abre_sin_contrasena():
    sin_permisos = pikepdf.Permissions(extract=False, print_lowres=False, print_highres=False, modify_other=False)
    data = make_pdf(pikepdf.Encryption(owner="dueño", user="", R=6, allow=sin_permisos))
    assert opens_without_password(unlock_pdf(data))


def test_pdf_sin_proteccion_y_archivos_no_pdf():
    with pytest.raises(PdfInputError, match="no hace falta"):
        unlock_pdf(make_pdf())
    with pytest.raises(PdfInputError, match="no es un PDF"):
        unlock_pdf(b"MZ ejecutable")


def test_api_unlock():
    data = make_pdf(pikepdf.Encryption(owner="o", user="abrir123", R=4))
    ok = client.post("/api/pdf/unlock", files={"file": ("a.pdf", data, "application/pdf")}, data={"password": "abrir123"})
    assert ok.status_code == 200
    assert ok.headers["content-type"] == "application/pdf"
    assert opens_without_password(ok.content)

    bad = client.post("/api/pdf/unlock", files={"file": ("a.pdf", data, "application/pdf")}, data={"password": "mal"})
    assert bad.status_code == 400
    assert "no es correcta" in bad.json()["detail"]
