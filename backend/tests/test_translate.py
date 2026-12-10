import pytest
from fastapi.testclient import TestClient

from app import translate as tr
from app.main import app

client = TestClient(app)
HAS_ES_EN = {("es", "en"), ("en", "es")} <= tr.installed_pairs()
HAS_FR = {("en", "fr"), ("fr", "en")} <= tr.installed_pairs()


def test_divide_en_frases_respetando_abreviaturas():
    texto = "Hola, Sr. García. ¿Cómo está? Bien. El precio es 3.5 euros! Fin"
    assert tr.split_sentences(texto) == ["Hola, Sr. García.", "¿Cómo está?", "Bien.", "El precio es 3.5 euros!", "Fin"]


def test_ruta_directa_o_por_el_ingles():
    pairs = {("es", "en"), ("en", "fr"), ("fr", "en")}
    assert tr.route("es", "en", pairs) == [("es", "en")]
    assert tr.route("es", "fr", pairs) == [("es", "en"), ("en", "fr")]
    assert tr.route("fr", "es", pairs) == []


@pytest.mark.parametrize(
    "texts,source,target,message",
    [
        (["hola"], "es", "es", "mismo"),
        ([], "es", "en", "No hay texto"),
        (["x" * 5001], "es", "en", "como máximo"),
        (["x" * 4000] * 6, "es", "en", "Demasiado texto"),
    ],
)
def test_validaciones(texts, source, target, message):
    with pytest.raises(tr.TranslateInputError, match=message):
        tr.validate(texts, source, target)


def test_api_rechaza_datos_invalidos():
    r = client.post("/api/translate", json={"source": "es", "target": "es", "texts": ["hola"]})
    assert r.status_code == 400
    r = client.post("/api/translate", json={"source": "es", "target": "en", "texts": "no es una lista"})
    assert r.status_code == 422


def test_api_par_sin_modelo_devuelve_503(monkeypatch):
    monkeypatch.setattr(tr, "installed_pairs", lambda: set())
    r = client.post("/api/translate", json={"source": "es", "target": "en", "texts": ["hola"]})
    assert r.status_code == 503


@pytest.mark.skipif(not HAS_ES_EN, reason="Modelos es↔en no instalados (scripts/download_models.py)")
def test_traduce_espanol_a_ingles_conservando_parrafos():
    result = tr.translate_texts(["El gato duerme en el sofá. Hoy hace sol.", "", "Muchas gracias."], "es", "en")
    assert len(result) == 3
    assert "cat" in result[0].lower() and "sun" in result[0].lower()
    assert result[1] == ""
    assert "thank" in result[2].lower()


@pytest.mark.skipif(not (HAS_ES_EN and HAS_FR), reason="Faltan modelos para probar la traducción por el inglés")
def test_traduce_pasando_por_el_ingles_y_api():
    r = client.post("/api/translate", json={"source": "es", "target": "fr", "texts": ["Buenos días, amigo."]})
    assert r.status_code == 200
    assert "bonjour" in r.json()["texts"][0].lower()
    langs = client.get("/api/translate/languages").json()["languages"]
    es = next(l for l in langs if l["code"] == "es")
    assert {"en", "fr"} <= set(es["targets"])
