"""Comprimir PDF.

Dos técnicas:
1. Sin pérdida: se reorganiza la estructura del PDF y se recomprimen sus datos internos.
2. Con pérdida (niveles «recomendado» y «máximo»): las fotos grandes se reducen
   de resolución y se guardan como JPG con menos calidad. El texto no se toca.
Si el resultado no es más pequeño, se devuelve el original.
"""

import io
from dataclasses import dataclass

import pikepdf
from pikepdf import Name, PdfImage
from PIL import Image

from .pdf_common import open_pdf, save_to_bytes


@dataclass(frozen=True)
class Level:
    max_side: int | None  # lado mayor máximo de cada imagen, en píxeles
    quality: int | None  # calidad JPG (None = no se tocan las imágenes)


LEVELS = {
    "baja": Level(max_side=None, quality=None),
    "recomendada": Level(max_side=2000, quality=72),
    "maxima": Level(max_side=1300, quality=55),
}

MIN_PIXELS = 100 * 100  # las imágenes muy pequeñas (iconos) no compensan


def _recompress_image(raw: pikepdf.Object, level: Level) -> bool:
    """Recomprime una imagen del PDF. Devuelve True si la ha sustituido."""
    # Casos que no tocamos para no estropear el aspecto del documento
    if raw.get("/ImageMask", False) or "/Decode" in raw or "/Mask" in raw:
        return False
    try:
        image = PdfImage(raw)
        if image.bits_per_component != 8 or image.indexed or image.is_separation or image.is_device_n:
            return False
        if image.colorspace not in ("/DeviceRGB", "/DeviceGray", "/ICCBased"):
            return False
        pil = image.as_pil_image()
    except Exception:  # formatos raros (JPEG 2000, JBIG2…): se dejan como están
        return False

    if pil.mode not in ("RGB", "L"):
        return False
    if pil.width * pil.height < MIN_PIXELS:
        return False

    if level.max_side and max(pil.size) > level.max_side:
        pil.thumbnail((level.max_side, level.max_side), Image.Resampling.LANCZOS)

    buffer = io.BytesIO()
    pil.save(buffer, format="JPEG", quality=level.quality, optimize=True)
    new_data = buffer.getvalue()
    if len(new_data) >= len(raw.read_raw_bytes()):
        return False

    raw.write(new_data, filter=Name.DCTDecode)
    raw.Width = pil.width
    raw.Height = pil.height
    raw.ColorSpace = Name.DeviceRGB if pil.mode == "RGB" else Name.DeviceGray
    raw.BitsPerComponent = 8
    if "/DecodeParms" in raw:
        del raw["/DecodeParms"]
    return True


def compress_pdf(data: bytes, level_name: str = "recomendada") -> tuple[bytes, int]:
    """Comprime un PDF. Devuelve (bytes resultantes, imágenes recomprimidas)."""
    level = LEVELS[level_name]
    changed = 0
    with open_pdf(data) as pdf:
        if level.quality is not None:
            seen: set[tuple[int, int]] = set()
            for page in pdf.pages:
                for raw in page.get_images().values():
                    key = raw.objgen
                    if key != (0, 0) and key in seen:
                        continue  # la misma imagen usada en varias páginas
                    seen.add(key)
                    if _recompress_image(raw, level):
                        changed += 1
        pdf.remove_unreferenced_resources()
        result = save_to_bytes(
            pdf,
            compress_streams=True,
            recompress_flate=True,
            object_stream_mode=pikepdf.ObjectStreamMode.generate,
        )
    if len(result) >= len(data):
        return data, 0
    return result, changed
