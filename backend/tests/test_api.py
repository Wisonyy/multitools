import io
import random

import pikepdf
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app import config
from app.compress import compress_pdf
from app.main import app
from app.pdf_common import PdfInputError
from app.protect import protect_pdf

client = TestClient(app)


def blank_pdf(pages: int = 2) -> bytes:
    pdf = pikepdf.new()
    for _ in range(pages):
        pdf.add_blank_page(page_size=(595, 842))
    out = io.BytesIO()
    pdf.save(out)
    return out.getvalue()


def photo_pdf() -> bytes:
    """PDF con una «foto» grande guardada con mucha calidad (como un escaneo pesado)."""
    random.seed(1)
    img = Image.new("RGB", (2400, 1800))
    px = img.load()
    for x in range(0, 2400, 4):
        for y in range(0, 1800, 4):
            c = ((x * 255) // 2400, (y * 255) // 1800, random.randint(0, 255))
            for dx in range(4):
                for dy in range(4):
                    px[x + dx, y + dy] = c
    out = io.BytesIO()
    img.save(out, "PDF", resolution=200, quality=95)
    return out.getvalue()


def encrypted_pdf() -> bytes:
    pdf = pikepdf.open(io.BytesIO(blank_pdf(1)))
    out = io.BytesIO()
    pdf.save(out, encryption=pikepdf.Encryption(owner="o", user="u"))
    return out.getvalue()


# ---------- Comprimir ----------

def test_compress_reduce_fotos_y_mantiene_paginas():
    original = photo_pdf()
    result, images = compress_pdf(original, "recomendada")
    assert images == 1
    assert len(result) < len(original) * 0.8
    with pikepdf.open(io.BytesIO(result)) as pdf:
        assert len(pdf.pages) == 1
        image = next(iter(pdf.pages[0].get_images().values()))
        assert max(int(image.Width), int(image.Height)) <= 2000


def test_compress_maxima_reduce_mas_que_recomendada():
    original = photo_pdf()
    recommended, _ = compress_pdf(original, "recomendada")
    maximum, _ = compress_pdf(original, "maxima")
    assert len(maximum) < len(recommended)


def test_compress_nunca_devuelve_algo_mas_grande():
    original = blank_pdf(1)
    result, _ = compress_pdf(original, "baja")
    assert len(result) <= len(original)


def test_compress_api():
    original = photo_pdf()
    r = client.post("/api/pdf/compress", files={"file": ("foto.pdf", original, "application/pdf")}, data={"level": "recomendada"})
    assert r.status_code == 200
    assert r.headers["content-type"] == "application/pdf"
    assert int(r.headers["x-original-size"]) == len(original)
    assert int(r.headers["x-result-size"]) == len(r.content) < len(original)
    assert r.content.startswith(b"%PDF-")


def test_compress_nivel_invalido():
    r = client.post("/api/pdf/compress", files={"file": ("a.pdf", blank_pdf(), "application/pdf")}, data={"level": "turbo"})
    assert r.status_code == 422


# ---------- Proteger ----------

def test_protect_necesita_la_contrasena_para_abrir():
    result = protect_pdf(blank_pdf(3), "secreto123", allow_print=True, allow_copy=False)
    with pytest.raises(pikepdf.PasswordError):
        pikepdf.open(io.BytesIO(result))
    with pikepdf.open(io.BytesIO(result), password="secreto123") as pdf:
        assert len(pdf.pages) == 3
        assert pdf.encryption.R == 6  # AES-256
        assert pdf.allow.print_highres is True
        assert pdf.allow.extract is False


def test_protect_api_y_validaciones():
    ok = client.post("/api/pdf/protect", files={"file": ("a.pdf", blank_pdf(), "application/pdf")}, data={"password": "clave-segura"})
    assert ok.status_code == 200
    with pikepdf.open(io.BytesIO(ok.content), password="clave-segura") as pdf:
        assert len(pdf.pages) == 2

    short = client.post("/api/pdf/protect", files={"file": ("a.pdf", blank_pdf(), "application/pdf")}, data={"password": "abc"})
    assert short.status_code == 400
    assert "al menos" in short.json()["detail"]


# ---------- Validaciones comunes ----------

@pytest.mark.parametrize("endpoint,extra", [("/api/pdf/compress", {}), ("/api/pdf/protect", {"password": "clave-segura"})])
def test_rechaza_archivos_que_no_son_pdf(endpoint, extra):
    r = client.post(endpoint, files={"file": ("virus.pdf", b"MZ\x90\x00 ejecutable", "application/pdf")}, data=extra)
    assert r.status_code == 400
    assert "no es un PDF" in r.json()["detail"]


def test_rechaza_pdf_con_contrasena():
    r = client.post("/api/pdf/compress", files={"file": ("p.pdf", encrypted_pdf(), "application/pdf")})
    assert r.status_code == 400
    assert "contraseña" in r.json()["detail"]


def test_rechaza_pdf_danado():
    with pytest.raises(PdfInputError):
        compress_pdf(b"%PDF-1.7\nesto no es un pdf de verdad", "baja")


def test_rechaza_archivos_demasiado_grandes(monkeypatch):
    monkeypatch.setattr(config, "MAX_UPLOAD_BYTES", 1000)
    import app.main as main

    monkeypatch.setattr(main, "_MAX_BODY", 2000)
    r = client.post("/api/pdf/compress", files={"file": ("g.pdf", b"%PDF-" + b"0" * 5000, "application/pdf")})
    assert r.status_code == 413


def test_health_y_cabeceras_de_seguridad():
    r = client.get("/api/health")
    assert r.json() == {"status": "ok"}
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["cache-control"] == "no-store"


def test_cors_solo_origenes_permitidos():
    allowed = client.options("/api/pdf/compress", headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "POST"})
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:5173"
    other = client.options("/api/pdf/compress", headers={"Origin": "https://otra-web.com", "Access-Control-Request-Method": "POST"})
    assert "access-control-allow-origin" not in other.headers
