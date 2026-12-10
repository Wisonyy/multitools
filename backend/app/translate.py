"""Traducción automática en nuestro propio servidor con los modelos abiertos de Argos Translate.

Usamos directamente CTranslate2 (MIT) y SentencePiece (Apache 2.0), sin el paquete
argostranslate, que arrastra dependencias muy pesadas (PyTorch). El texto se traduce en
memoria y no se envía a ningún servicio externo ni se guarda.
"""

import json
import os
import re
import threading
from collections import OrderedDict
from pathlib import Path

MODELS_DIR = Path(os.getenv("MODELS_DIR", Path(__file__).resolve().parent.parent / "models"))
THREADS = int(os.getenv("TRANSLATE_THREADS", "2"))
MAX_LOADED_MODELS = int(os.getenv("TRANSLATE_MAX_MODELS", "3"))  # cada modelo ocupa ~150–400 MB de RAM

MAX_TEXTS = 400
MAX_TEXT_CHARS = 5000
MAX_TOTAL_CHARS = 20000
PIVOT = "en"

LANGUAGE_NAMES = {
    "es": "Español",
    "en": "Inglés",
    "fr": "Francés",
    "pt": "Portugués",
    "de": "Alemán",
    "it": "Italiano",
}


class TranslateInputError(ValueError):
    """Error en los datos enviados por el usuario (se muestra tal cual)."""


class TranslateUnavailableError(RuntimeError):
    """No hay modelo instalado para ese par de idiomas."""


def installed_pairs() -> set[tuple[str, str]]:
    pairs = set()
    if MODELS_DIR.is_dir():
        for folder in MODELS_DIR.iterdir():
            meta = folder / "metadata.json"
            if folder.is_dir() and meta.exists():
                data = json.loads(meta.read_text(encoding="utf-8"))
                pairs.add((data["from_code"], data["to_code"]))
    return pairs


def route(source: str, target: str, pairs: set[tuple[str, str]] | None = None) -> list[tuple[str, str]]:
    """Pasos de traducción: directo si hay modelo, o pasando por el inglés."""
    pairs = installed_pairs() if pairs is None else pairs
    if (source, target) in pairs:
        return [(source, target)]
    if (source, PIVOT) in pairs and (PIVOT, target) in pairs:
        return [(source, PIVOT), (PIVOT, target)]
    return []


def available_languages() -> list[dict]:
    """Idiomas que se pueden traducir entre sí con los modelos instalados."""
    pairs = installed_pairs()
    codes = sorted({code for pair in pairs for code in pair}, key=lambda c: (c != "es", LANGUAGE_NAMES.get(c, c)))
    return [
        {"code": c, "name": LANGUAGE_NAMES.get(c, c), "targets": [t for t in codes if t != c and route(c, t, pairs)]}
        for c in codes
    ]


class _SentencePiece:
    """Tokenizador de la mayoría de modelos de Argos."""

    def __init__(self, path: Path):
        import sentencepiece

        self.sp = sentencepiece.SentencePieceProcessor(model_file=str(path))

    def encode(self, sentences: list[str]) -> list[list[str]]:
        return self.sp.encode(sentences, out_type=str)

    def decode(self, tokens: list[str]) -> str:
        return self.sp.decode_pieces(tokens).replace("▁", " ").strip()


class _MosesBpe:
    """Tokenizador de los modelos OPUS-MT antiguos: Moses + BPE (subword-nmt, formato 0.2)."""

    def __init__(self, path: Path, source: str, target: str):
        from sacremoses import MosesDetokenizer, MosesPunctNormalizer, MosesTokenizer

        self.normalizer = MosesPunctNormalizer(source)
        self.tokenizer = MosesTokenizer(source)
        self.detokenizer = MosesDetokenizer(target)
        lines = path.read_text(encoding="utf-8").splitlines()
        if lines and lines[0].startswith("#version"):
            lines = lines[1:]
        self.ranks = {tuple(line.split()): i for i, line in enumerate(lines) if len(line.split()) == 2}
        self.cache: dict[str, list[str]] = {}

    def _segment_word(self, word: str) -> list[str]:
        if word in self.cache:
            return self.cache[word]
        parts = list(word[:-1]) + [word[-1] + "</w>"]
        while len(parts) > 1:
            # Unimos el par de piezas con menor rango (el que se aprendió antes)
            rank, best = min(((self.ranks.get(pair, float("inf")), pair) for pair in zip(parts, parts[1:])), key=lambda x: x[0])
            if rank == float("inf"):
                break
            merged, i = [], 0
            while i < len(parts):
                if i < len(parts) - 1 and (parts[i], parts[i + 1]) == best:
                    merged.append(parts[i] + parts[i + 1])
                    i += 2
                else:
                    merged.append(parts[i])
                    i += 1
            parts = merged
        if parts[-1] == "</w>":
            parts = parts[:-1]
        elif parts[-1].endswith("</w>"):
            parts[-1] = parts[-1][:-4]
        result = [p + "@@" for p in parts[:-1]] + parts[-1:]
        if len(self.cache) < 50000:
            self.cache[word] = result
        return result

    def encode(self, sentences: list[str]) -> list[list[str]]:
        out = []
        for sentence in sentences:
            words = self.tokenizer.tokenize(self.normalizer.normalize(sentence), escape=False)
            out.append([piece for word in words for piece in self._segment_word(word)])
        return out

    def decode(self, tokens: list[str]) -> str:
        return self.detokenizer.detokenize(" ".join(tokens).replace("@@ ", "").split(" "))


class _Model:
    def __init__(self, folder: Path, source: str, target: str):
        import ctranslate2  # importación diferida: el resto de la API funciona aunque no esté instalado

        model_dir = folder / "model"
        if (folder / "sentencepiece.model").exists():
            self.tokenizer = _SentencePiece(folder / "sentencepiece.model")
        elif (folder / "bpe.model").exists():
            self.tokenizer = _MosesBpe(folder / "bpe.model", source, target)
        else:
            raise TranslateUnavailableError(f"Modelo incompleto en {folder.name}")
        if not model_dir.is_dir():
            raise TranslateUnavailableError(f"Modelo incompleto en {folder.name}")
        self.translator = ctranslate2.Translator(str(model_dir), device="cpu", inter_threads=1, intra_threads=THREADS)
        self.lock = threading.Lock()

    def translate(self, sentences: list[str]) -> list[str]:
        if not sentences:
            return []
        tokens = self.tokenizer.encode(sentences)
        with self.lock:
            results = self.translator.translate_batch(tokens, beam_size=2, max_batch_size=32, max_decoding_length=512)
        return [self.tokenizer.decode(r.hypotheses[0]) for r in results]


_cache: "OrderedDict[tuple[str, str], _Model]" = OrderedDict()
_cache_lock = threading.Lock()


def _model(pair: tuple[str, str]) -> _Model:
    with _cache_lock:
        if pair in _cache:
            _cache.move_to_end(pair)
            return _cache[pair]
        folder = MODELS_DIR / f"{pair[0]}_{pair[1]}"
        model = _Model(folder, *pair)
        _cache[pair] = model
        while len(_cache) > MAX_LOADED_MODELS:
            _cache.popitem(last=False)  # liberamos el que lleva más tiempo sin usarse
        return model


# Fin de frase: . ! ? … seguido de espacio y mayúscula (o ¿ ¡ « comillas)
_SENTENCE_END = re.compile(r"(?<=[.!?…])[\"'»”)]*\s+(?=[¿¡«\"'“(]?[A-ZÁÉÍÓÚÑÜÀÈÌÒÙÇ0-9])")
_ABBREVIATIONS = re.compile(r"\b(Sr|Sra|Srta|Dr|Dra|Lic|Ing|etc|pág|núm|art|Mr|Mrs|Ms|St|vs|p\. ej|e\.g|i\.e)\.$", re.IGNORECASE)


def split_sentences(text: str) -> list[str]:
    """Divide un párrafo en frases (los modelos traducen mejor frase a frase)."""
    pieces = _SENTENCE_END.split(text.strip())
    sentences: list[str] = []
    for piece in pieces:
        if sentences and _ABBREVIATIONS.search(sentences[-1]):
            sentences[-1] += " " + piece  # «Sr. García»: no era el final de la frase
        elif piece:
            sentences.append(piece)
    return sentences


def validate(texts: list[str], source: str, target: str) -> None:
    if source == target:
        raise TranslateInputError("El idioma de origen y el de destino son el mismo.")
    if not texts:
        raise TranslateInputError("No hay texto para traducir.")
    if len(texts) > MAX_TEXTS:
        raise TranslateInputError(f"Demasiados fragmentos en una petición (máximo {MAX_TEXTS}).")
    if any(len(t) > MAX_TEXT_CHARS for t in texts):
        raise TranslateInputError(f"Cada fragmento puede tener como máximo {MAX_TEXT_CHARS} caracteres.")
    if sum(len(t) for t in texts) > MAX_TOTAL_CHARS:
        raise TranslateInputError(f"Demasiado texto en una petición (máximo {MAX_TOTAL_CHARS} caracteres).")


def translate_texts(texts: list[str], source: str, target: str) -> list[str]:
    """Traduce una lista de párrafos conservando el orden y los párrafos vacíos."""
    validate(texts, source, target)
    steps = route(source, target)
    if not steps:
        raise TranslateUnavailableError(f"No hay modelo para traducir de {source} a {target}.")

    # Juntamos todas las frases para traducirlas en lotes (mucho más rápido)
    current = list(texts)
    for pair in steps:
        model = _model(pair)
        split = [split_sentences(t) for t in current]
        flat = [s for sentences in split for s in sentences]
        translated = iter(model.translate(flat))
        current = [" ".join(next(translated) for _ in sentences) for sentences in split]
    return current
