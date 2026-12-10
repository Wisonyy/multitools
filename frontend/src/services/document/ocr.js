/**
 * Reconocimiento de texto (OCR) en el navegador con Tesseract.js (licencia Apache 2.0).
 * La imagen nunca sale del dispositivo. Los archivos del motor y de los idiomas se sirven
 * desde nuestra propia web (carpeta /ocr), no desde un CDN externo.
 */
import { createWorker, OEM } from 'tesseract.js'
import { renderPage } from '../pdf/pdfRender.js'

export const OCR_LANGUAGES = [
  { value: 'spa', label: 'Español' },
  { value: 'eng', label: 'Inglés' },
  { value: 'spa+eng', label: 'Español e inglés' },
]

const assets = () => new URL('/ocr/', window.location.origin).href

let current = null // { langs, worker: Promise<Worker> }
let listener = null // progreso del trabajo en curso

async function getWorker(langs) {
  if (current?.langs === langs) return current.worker
  if (current) (await current.worker.catch(() => null))?.terminate()
  const worker = createWorker(langs.split('+'), OEM.LSTM_ONLY, {
    workerPath: `${assets()}worker.min.js`,
    corePath: assets(),
    langPath: assets().replace(/\/$/, ''),
    gzip: true,
    cacheMethod: 'write', // guarda los idiomas en el navegador para no descargarlos cada vez
    logger: (m) => {
      if (m.status === 'recognizing text') listener?.(m.progress)
    },
  })
  current = { langs, worker }
  worker.catch(() => {
    if (current?.worker === worker) current = null
  })
  return worker
}

/** Libera la memoria del motor de OCR (unos 100 MB). */
export async function releaseOcr() {
  const previous = current
  current = null
  ;(await previous?.worker.catch(() => null))?.terminate()
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)] ?? 0
}

/** Une las líneas de un párrafo reconocido, recomponiendo las palabras cortadas con guion. */
function joinLines(lines) {
  let text = ''
  for (const line of lines) {
    const t = line.text.replace(/\s+/g, ' ').trim()
    if (!t) continue
    if (/[a-záéíóúñü]-$/i.test(text) && /^[a-záéíóúñü]/.test(t)) text = text.slice(0, -1) + t
    else text += (text ? ' ' : '') + t
  }
  return text
}

/**
 * Reconoce el texto de una imagen o canvas.
 * @param {number} scale - píxeles por punto, para devolver las medidas en puntos
 * @returns {Promise<object[]>} bloques de párrafo (ver layout.js)
 */
export async function recognizeImage(image, { langs = 'spa', scale = 1, onProgress } = {}) {
  const worker = await getWorker(langs)
  listener = onProgress
  try {
    const { data } = await worker.recognize(image, {}, { blocks: true, text: true })
    const paragraphs = (data.blocks ?? []).flatMap((block) => block.paragraphs ?? [])
    return paragraphs
      .filter((p) => p.confidence >= 35 || p.text.trim().length > 20) // descartamos «ruido» (manchas, bordes)
      .map((p) => {
        const heights = p.lines.map((l) => l.bbox.y1 - l.bbox.y0).filter((h) => h > 0)
        return {
          type: 'paragraph',
          text: joinLines(p.lines),
          size: Math.round(((median(heights) * 0.75) / scale) * 2) / 2 || 11,
          bold: false,
          level: 0,
          top: p.bbox.y0 / scale,
        }
      })
      .filter((p) => p.text)
  } finally {
    listener = null
  }
}

/** Reconoce una página de un PDF dibujándola a buena resolución (≈ 250 ppp en A4). */
export async function recognizePdfPage(doc, pageNumber, { langs, onProgress } = {}) {
  const page = await doc.getPage(pageNumber)
  const { width } = page.getViewport({ scale: 1 })
  const scale = Math.min(4, Math.max(1.5, 2100 / width))
  const canvas = await renderPage(doc, pageNumber, { scale })
  try {
    // La escala real puede ser menor si la página es enorme (límite de píxeles)
    return await recognizeImage(canvas, { langs, scale: canvas.width / width, onProgress })
  } finally {
    canvas.width = canvas.height = 0
  }
}
