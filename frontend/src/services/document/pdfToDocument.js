/**
 * Convierte un PDF abierto con pdf.js en un «documento» (párrafos, títulos e imágenes)
 * que después se puede guardar como Word, como texto o traducir. Ver layout.js.
 *
 * Las páginas sin texto (escaneadas) se pueden pasar por OCR mediante `recognizePage`,
 * que se inyecta desde fuera para que este módulo no dependa del motor de OCR.
 */
import { OPS } from 'pdfjs-dist'
import { assignHeadings, buildLines, buildParagraphs } from './layout.js'

/** Por debajo de estos caracteres consideramos que la página no tiene texto real. */
export const MIN_PAGE_CHARS = 15
const MAX_IMAGE_SIDE = 1600

const BOLD_FONT = /bold|black|heavy|semibold|demibold|-bd\b|,bd\b/i

function fontOf(page, id) {
  try {
    return page.commonObjs.get(id) // ya está cargada tras getOperatorList
  } catch {
    return null
  }
}

function multiply(m, t) {
  return [m[0] * t[0] + m[2] * t[1], m[1] * t[0] + m[3] * t[1], m[0] * t[2] + m[2] * t[3], m[1] * t[2] + m[3] * t[3], m[0] * t[4] + m[2] * t[5] + m[4], m[1] * t[4] + m[3] * t[5] + m[5]]
}

/** Recorre las órdenes de dibujo y devuelve dónde se pinta cada imagen (en puntos visuales). */
function imagePlacements(ops, viewport) {
  const placements = []
  let matrix = [1, 0, 0, 1, 0, 0]
  const stack = []
  ops.fnArray.forEach((fn, i) => {
    if (fn === OPS.save) stack.push(matrix)
    else if (fn === OPS.restore) matrix = stack.pop() ?? [1, 0, 0, 1, 0, 0]
    else if (fn === OPS.transform) matrix = multiply(matrix, ops.argsArray[i])
    else if (fn === OPS.paintImageXObject) {
      const corners = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) =>
        viewport.convertToViewportPoint(matrix[0] * u + matrix[2] * v + matrix[4], matrix[1] * u + matrix[3] * v + matrix[5]),
      )
      const xs = corners.map((c) => c[0])
      const ys = corners.map((c) => c[1])
      placements.push({ id: ops.argsArray[i][0], top: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) })
    }
  })
  return placements
}

/** Convierte una imagen decodificada por pdf.js en JPG. Devuelve null si no se puede. */
async function imageToJpeg(obj) {
  if (!obj?.width || !obj?.height || typeof document === 'undefined') return null
  const source = document.createElement('canvas')
  source.width = obj.width
  source.height = obj.height
  const ctx = source.getContext('2d')
  if (obj.bitmap) {
    ctx.drawImage(obj.bitmap, 0, 0)
  } else if (obj.data) {
    const rgba = new Uint8ClampedArray(obj.width * obj.height * 4)
    const { data } = obj
    if (data.length === rgba.length) rgba.set(data)
    else if (data.length === obj.width * obj.height * 3) {
      for (let s = 0, d = 0; s < data.length; s += 3, d += 4) [rgba[d], rgba[d + 1], rgba[d + 2], rgba[d + 3]] = [data[s], data[s + 1], data[s + 2], 255]
    } else return null // formatos poco habituales (1 bit por píxel): los omitimos
    ctx.putImageData(new ImageData(rgba, obj.width, obj.height), 0, 0)
  } else return null

  // Reducimos las imágenes enormes y ponemos fondo blanco (JPG no admite transparencia)
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(obj.width, obj.height))
  const out = document.createElement('canvas')
  out.width = Math.max(1, Math.round(obj.width * scale))
  out.height = Math.max(1, Math.round(obj.height * scale))
  const octx = out.getContext('2d')
  octx.fillStyle = '#ffffff'
  octx.fillRect(0, 0, out.width, out.height)
  octx.drawImage(source, 0, 0, out.width, out.height)
  const blob = await new Promise((resolve) => out.toBlob(resolve, 'image/jpeg', 0.85))
  source.width = source.height = out.width = out.height = 0
  return blob ? new Uint8Array(await blob.arrayBuffer()) : null
}

async function pageImages(page, ops, viewport) {
  const pageArea = viewport.width * viewport.height
  const images = []
  for (const place of imagePlacements(ops, viewport)) {
    // Omitimos adornos diminutos y las imágenes que ocupan toda la página (fondos o escaneos)
    if (place.width < 24 || place.height < 24 || place.width * place.height > pageArea * 0.85) continue
    let obj = null
    try {
      obj = place.id.startsWith('g_') ? page.commonObjs.get(place.id) : page.objs.get(place.id)
    } catch {
      continue
    }
    const png = await imageToJpeg(obj)
    if (png) images.push({ type: 'image', png, width: place.width, height: place.height, top: place.top })
  }
  return images
}

/**
 * @param {import('pdfjs-dist').PDFDocumentProxy} doc
 * @param {{
 *   images?: boolean,
 *   recognizePage?: (pageNumber: number, onProgress: (p: number) => void) => Promise<object[]>,
 *   onProgress?: (info: { page: number, pageCount: number, stage: 'text'|'ocr', progress: number }) => void,
 *   signal?: AbortSignal,
 *   pages?: number[],
 * }} options  recognizePage: OCR para páginas sin texto (si no se da, se dejan vacías).
 *   pages: índices (base 0) de las páginas a procesar; por defecto, todas.
 * @returns {Promise<{ pages: { ocr: boolean, blocks: object[] }[], ocrPages: number, scannedPages: number }>}
 */
export async function extractDocument(doc, { images = true, recognizePage, onProgress, signal, pages: only } = {}) {
  const pages = []
  let ocrPages = 0
  let scannedPages = 0
  const numbers = only?.length ? only.map((i) => i + 1).filter((n) => n >= 1 && n <= doc.numPages) : Array.from({ length: doc.numPages }, (_, i) => i + 1)
  for (const [position, n] of numbers.entries()) {
    const step = { page: position + 1, pageCount: numbers.length }
    if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError')
    onProgress?.({ ...step, stage: 'text', progress: 0 })
    const page = await doc.getPage(n)
    const viewport = page.getViewport({ scale: 1 })
    const ops = await page.getOperatorList() // también carga las fuentes (para saber si son negrita)
    const content = await page.getTextContent()

    const items = content.items
      .filter((it) => typeof it.str === 'string')
      .map((it) => {
        const [, , c, d, e, f] = it.transform
        const [x, y] = viewport.convertToViewportPoint(e, f)
        const font = fontOf(page, it.fontName)
        return { str: it.str, x, y, width: it.width, size: Math.hypot(c, d) || 10, hasEOL: it.hasEOL, bold: Boolean(font?.bold || BOLD_FONT.test(font?.name ?? '')) }
      })
    let blocks = buildParagraphs(buildLines(items))
    const chars = blocks.reduce((s, b) => s + b.text.replace(/\s/g, '').length, 0)
    let ocr = false
    if (chars < MIN_PAGE_CHARS) {
      scannedPages++
      if (recognizePage) {
        onProgress?.({ ...step, stage: 'ocr', progress: 0 })
        blocks = await recognizePage(n, (progress) => onProgress?.({ ...step, stage: 'ocr', progress }))
        ocr = true
        ocrPages++
      }
    }
    if (images) blocks = [...blocks, ...(await pageImages(page, ops, viewport))].sort((a, b) => a.top - b.top)
    pages.push({ number: n, ocr, blocks })
    page.cleanup()
  }
  return { ...assignHeadings({ pages }), ocrPages, scannedPages }
}
