"""Descarga los modelos de traducción de Argos Translate (abiertos, licencia CC0/MIT).

Uso (desde la carpeta backend):
    .venv/Scripts/python scripts/download_models.py            # todos los idiomas
    .venv/Scripts/python scripts/download_models.py en_es es_en  # solo algunos pares

Cada modelo ocupa entre 65 y 285 MB. Se guardan en backend/models/<origen>_<destino>/
(carpeta excluida de Git). Solo se descargan por HTTPS desde el índice oficial de Argos.
"""

import hashlib
import io
import json
import shutil
import sys
import urllib.request
import zipfile
from pathlib import Path

INDEX_URL = "https://raw.githubusercontent.com/argosopentech/argospm-index/main/index.json"
# Traducimos entre estos idiomas pasando por el inglés cuando no hay modelo directo
DEFAULT_PAIRS = ["en_es", "es_en", "en_fr", "fr_en", "en_pt", "pt_en", "en_de", "de_en", "en_it", "it_en"]
MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
MAX_DOWNLOAD = 600 * 1024 * 1024


def fetch(url: str, limit: int) -> bytes:
    if not url.startswith("https://"):
        raise ValueError(f"Solo se permiten descargas HTTPS: {url}")
    request = urllib.request.Request(url, headers={"User-Agent": "model-downloader"})
    with urllib.request.urlopen(request, timeout=60) as response:  # noqa: S310 (URL comprobada arriba)
        data = response.read(limit + 1)
    if len(data) > limit:
        raise ValueError("Descarga demasiado grande")
    return data


def safe_extract(archive: zipfile.ZipFile, target: Path) -> None:
    """Extrae sin permitir rutas que salgan de la carpeta de destino (zip slip)."""
    root = target.resolve()
    for member in archive.infolist():
        destination = (target / member.filename).resolve()
        if root != destination and root not in destination.parents:
            raise ValueError(f"Ruta no permitida dentro del modelo: {member.filename}")
    archive.extractall(target)


def install(package: dict) -> None:
    pair = f"{package['from_code']}_{package['to_code']}"
    target = MODELS_DIR / pair
    if (target / "metadata.json").exists():
        print(f"{pair}: ya instalado")
        return
    url = next(link for link in package["links"] if link.startswith("https://"))
    print(f"{pair}: descargando {url} …", flush=True)
    data = fetch(url, MAX_DOWNLOAD)
    print(f"{pair}: {len(data) / 1024 / 1024:.0f} MB, sha256 {hashlib.sha256(data).hexdigest()}")
    tmp = MODELS_DIR / f".{pair}.tmp"
    shutil.rmtree(tmp, ignore_errors=True)
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        safe_extract(archive, tmp)
    # El .argosmodel contiene una única carpeta con el modelo: la movemos a models/<par>
    inner = next(p for p in tmp.iterdir() if p.is_dir())
    shutil.rmtree(target, ignore_errors=True)
    shutil.move(str(inner), str(target))
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"{pair}: instalado en {target}")


def main(pairs: list[str]) -> None:
    MODELS_DIR.mkdir(exist_ok=True)
    index = json.loads(fetch(INDEX_URL, 5 * 1024 * 1024))
    by_pair = {f"{p['from_code']}_{p['to_code']}": p for p in index}
    for pair in pairs:
        if pair not in by_pair:
            print(f"{pair}: no existe en el índice de Argos")
            continue
        install(by_pair[pair])


if __name__ == "__main__":
    main(sys.argv[1:] or DEFAULT_PAIRS)
