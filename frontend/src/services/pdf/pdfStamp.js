/**
 * Estampar contenido sobre páginas PDF (marca de agua, números de página, firmas).
 *
 * Un PDF puede tener páginas "giradas" (atributo /Rotate). Para que lo que añadimos se vea
 * derecho y en el sitio esperado, trabajamos en coordenadas "visuales" (como se ve la página
 * en pantalla, origen abajo a la izquierda) y las convertimos al sistema interno de la página.
 */
import { StandardFonts, degrees, rgb } from '@cantoo/pdf-lib'
import { PdfError, loadPdf } from './pdfOps.js'

/** Tamaño de la página tal y como se ve (ancho y alto se intercambian si está girada 90° o 270°). */
export function visualSize(rotation, box) {
  return rotation % 180 === 0 ? { width: box.width, height: box.height } : { width: box.height, height: box.width }
}

/**
 * Convierte un punto visual (vx, vy) a coordenadas internas de la página.
 * @param {number} rotation - 0, 90, 180 o 270 (giro de la página en sentido horario)
 * @param {{ x: number, y: number, width: number, height: number }} box - CropBox de la página
 */
export function toUserSpace(rotation, box, vx, vy) {
  const { x: ox, y: oy, width: w, height: h } = box
  switch (rotation) {
    case 90:
      return { x: ox + w - vy, y: oy + vx }
    case 180:
      return { x: ox + w - vx, y: oy + h - vy }
    case 270:
      return { x: ox + vy, y: oy + h - vx }
    default:
      return { x: ox + vx, y: oy + vy }
  }
}

const normalizeRotation = (angle) => ((Math.round(angle / 90) * 90) % 360 + 360) % 360

function pageFrame(page) {
  const rotation = normalizeRotation(page.getRotation().angle)
  const box = page.getCropBox()
  return { rotation, box, ...visualSize(rotation, box) }
}

/** Gira el vector (x, y) un ángulo en grados (sentido antihorario). */
function rotateVector(x, y, angle) {
  const r = (angle * Math.PI) / 180
  return { x: x * Math.cos(r) - y * Math.sin(r), y: x * Math.sin(r) + y * Math.cos(r) }
}

/** Dibuja texto en coordenadas visuales: (vx, vy) es la esquina inferior izquierda del texto. */
function drawVisualText(page, frame, text, { vx, vy, angle = 0, ...options }) {
  const point = toUserSpace(frame.rotation, frame.box, vx, vy)
  page.drawText(text, { ...options, x: point.x, y: point.y, rotate: degrees(angle + frame.rotation) })
}

export function hexToRgb(hex) {
  const value = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1] ?? '000000'
  const n = parseInt(value, 16)
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

/** Comprueba que la fuente estándar pueda escribir el texto (admite tildes, ñ y €; no emojis). */
export function unsupportedCharacters(font, text) {
  const supported = new Set(font.getCharacterSet())
  return [...new Set([...text].filter((ch) => !supported.has(ch.codePointAt(0)) && ch !== ' '))]
}

async function prepare(bytes, fontName, text) {
  const doc = await loadPdf(bytes)
  const font = await doc.embedFont(fontName)
  if (text !== undefined) {
    const bad = unsupportedCharacters(font, text)
    if (bad.length) throw new PdfError(`Estos caracteres no se pueden usar: ${bad.join(' ')}`, 'chars')
  }
  return { doc, font }
}

const selectedPages = (doc, pages) => (pages ?? doc.getPageIndices()).map((i) => doc.getPage(i))

/**
 * Añade una marca de agua de texto.
 * @param {Uint8Array} bytes
 * @param {{ text: string, size?: number, color?: string, opacity?: number, angle?: number,
 *           layout?: 'center'|'mosaic', pages?: number[] }} options
 */
export async function addTextWatermark(bytes, { text, size = 60, color = '#ff0000', opacity = 0.25, angle = 45, layout = 'center', pages }) {
  const clean = String(text ?? '').trim()
  if (!clean) throw new PdfError('Escribe el texto de la marca de agua.', 'empty')
  const { doc, font } = await prepare(bytes, StandardFonts.HelveticaBold, clean)
  const width = font.widthOfTextAtSize(clean, size)
  const height = font.heightAtSize(size, { descender: false })

  for (const page of selectedPages(doc, pages)) {
    const frame = pageFrame(page)
    const centers = []
    if (layout === 'mosaic') {
      // Cuadrícula alineada con el texto (girada con él): filas paralelas y separadas sin solaparse
      const along = width + size * 1.5
      const across = size * 2.6
      const reach = Math.hypot(frame.width, frame.height) / 2 + along
      for (let b = -reach, row = 0; b <= reach; b += across, row++) {
        for (let a = -reach + (row % 2 ? along / 2 : 0); a <= reach; a += along) {
          const v = rotateVector(a, b, angle)
          const cx = frame.width / 2 + v.x
          const cy = frame.height / 2 + v.y
          if (cx > -width / 2 && cx < frame.width + width / 2 && cy > -width / 2 && cy < frame.height + width / 2) centers.push({ cx, cy })
        }
      }
    } else {
      centers.push({ cx: frame.width / 2, cy: frame.height / 2 })
    }
    for (const { cx, cy } of centers) {
      // Desde el centro del texto hasta su esquina inferior izquierda, teniendo en cuenta el giro
      const offset = rotateVector(-width / 2, -height / 2, angle)
      drawVisualText(page, frame, clean, { vx: cx + offset.x, vy: cy + offset.y, angle, size, font, color: hexToRgb(color), opacity })
    }
  }
  return doc.save()
}

export const NUMBER_FORMATS = {
  n: (n) => `${n}`,
  pagina: (n) => `Página ${n}`,
  'n-de-total': (n, total) => `${n} / ${total}`,
  'pagina-de-total': (n, total) => `Página ${n} de ${total}`,
}

/**
 * Numera las páginas.
 * @param {{ position?: string, format?: keyof NUMBER_FORMATS, start?: number, size?: number,
 *           margin?: number, color?: string, pages?: number[], label?: string }} options
 *   position: 'bottom-center' | 'bottom-left' | 'bottom-right' | 'top-center' | 'top-left' | 'top-right'
 *   label: texto fijo para todas las páginas (lo usa la vista previa, que solo tiene una página)
 */
export async function addPageNumbers(bytes, { position = 'bottom-center', format = 'n', start = 1, size = 11, margin = 28, color = '#333333', pages, label: fixedLabel } = {}) {
  const { doc, font } = await prepare(bytes, StandardFonts.Helvetica)
  const targets = pages ?? doc.getPageIndices()
  const total = targets.length + start - 1
  const [vertical, horizontal] = position.split('-')
  const render = NUMBER_FORMATS[format] ?? NUMBER_FORMATS.n

  targets.forEach((index, i) => {
    const page = doc.getPage(index)
    const frame = pageFrame(page)
    const label = fixedLabel ?? render(start + i, total)
    const width = font.widthOfTextAtSize(label, size)
    const vx = horizontal === 'left' ? margin : horizontal === 'right' ? frame.width - margin - width : (frame.width - width) / 2
    const vy = vertical === 'top' ? frame.height - margin - size : margin
    drawVisualText(page, frame, label, { vx, vy, size, font, color: hexToRgb(color) })
  })
  return doc.save()
}

/**
 * Coloca una imagen PNG (p. ej. una firma) en una o varias páginas.
 * Cada colocación usa medidas relativas (0–1) a la página tal como se ve, contadas desde
 * la esquina SUPERIOR izquierda, igual que en la pantalla: { page, left, top, width, height }.
 * Así no depende del zoom con el que se muestre la vista previa.
 */
export async function addImages(bytes, pngBytes, placements) {
  if (!placements?.length) throw new PdfError('Coloca la firma al menos en una página.', 'empty')
  const doc = await loadPdf(bytes)
  const image = await doc.embedPng(pngBytes)
  for (const { page: index, left, top, width, height } of placements) {
    if (!Number.isInteger(index) || index < 0 || index >= doc.getPageCount()) throw new PdfError('La página elegida no existe.', 'page')
    const page = doc.getPage(index)
    const frame = pageFrame(page)
    const w = width * frame.width
    const h = height * frame.height
    const origin = toUserSpace(frame.rotation, frame.box, left * frame.width, (1 - top - height) * frame.height)
    page.drawImage(image, { x: origin.x, y: origin.y, width: w, height: h, rotate: degrees(frame.rotation) })
  }
  return doc.save()
}
