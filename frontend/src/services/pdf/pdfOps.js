/**
 * Operaciones con PDF que se ejecutan en el navegador (con @cantoo/pdf-lib).
 * Reciben y devuelven bytes (Uint8Array), así que también se pueden probar en Node.
 */
import { PDFDocument, degrees } from '@cantoo/pdf-lib'

export class PdfError extends Error {
  constructor(message, code) {
    super(message)
    this.name = 'PdfError'
    this.code = code
  }
}

const CREATOR = 'MultiTools Online'

/** Abre un PDF y traduce los fallos a mensajes comprensibles. */
export async function loadPdf(bytes, name = 'El archivo') {
  let doc
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false })
  } catch (err) {
    if (/encrypt/i.test(`${err?.name} ${err?.message}`)) {
      throw new PdfError(`${name} está protegido con contraseña. Quítale la protección antes de usarlo.`, 'encrypted')
    }
    throw new PdfError(`${name} está dañado o no es un PDF válido.`, 'invalid')
  }
  if (doc.isEncrypted) {
    throw new PdfError(`${name} está protegido con contraseña. Quítale la protección antes de usarlo.`, 'encrypted')
  }
  if (doc.getPageCount() === 0) throw new PdfError(`${name} no tiene páginas.`, 'empty')
  return doc
}

async function newDocument() {
  const doc = await PDFDocument.create()
  doc.setCreator(CREATOR)
  doc.setProducer(CREATOR)
  return doc
}

/** Une varios PDF (en el orden recibido) en uno solo. */
export async function mergePdfs(sources) {
  if (sources.length < 2) throw new PdfError('Añade al menos 2 archivos PDF para unirlos.', 'few')
  const out = await newDocument()
  for (const { bytes, name } of sources) {
    const src = await loadPdf(bytes, `«${name}»`)
    const pages = await out.copyPages(src, src.getPageIndices())
    pages.forEach((p) => out.addPage(p))
  }
  return out.save()
}

/** Crea un PDF nuevo solo con las páginas indicadas (índices base 0, en ese orden). */
export async function extractPages(srcOrBytes, indices) {
  const src = srcOrBytes instanceof PDFDocument ? srcOrBytes : await loadPdf(srcOrBytes)
  const out = await newDocument()
  const pages = await out.copyPages(src, indices)
  pages.forEach((p) => out.addPage(p))
  return out.save()
}

/** Divide un PDF en varios: un archivo por cada grupo de páginas. */
export async function splitPdf(bytes, groups) {
  const src = await loadPdf(bytes)
  const results = []
  for (const group of groups) results.push(await extractPages(src, group))
  return results
}

/**
 * Edita las páginas: el orden de `pages` es el nuevo orden, las que no aparecen se eliminan
 * y `rotation` (0, 90, 180, 270) se suma al giro que ya tuviera cada página.
 * @param {{ index: number, rotation: number }[]} pages
 */
export async function editPdf(bytes, pages) {
  if (!pages.length) throw new PdfError('El documento debe conservar al menos una página.', 'empty')
  const src = await loadPdf(bytes)
  const out = await newDocument()
  const copied = await out.copyPages(src, pages.map((p) => p.index))
  copied.forEach((page, i) => {
    const extra = ((pages[i].rotation % 360) + 360) % 360
    if (extra) page.setRotation(degrees((page.getRotation().angle + extra) % 360))
    out.addPage(page)
  })
  return out.save()
}

/** Número de páginas de un PDF (validándolo). */
export async function getPageCount(bytes, name) {
  return (await loadPdf(bytes, name)).getPageCount()
}

/**
 * Lee la orientación EXIF de una foto JPEG (1 = normal, 3 = 180°, 6 = 90° horario, 8 = 90° antihorario).
 * Los móviles guardan así las fotos giradas; sin esto saldrían torcidas en el PDF.
 */
export function readJpegOrientation(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return 1
  let offset = 2
  while (offset + 4 <= view.byteLength) {
    const marker = view.getUint16(offset)
    if ((marker & 0xff00) !== 0xff00) return 1
    const size = view.getUint16(offset + 2)
    if (marker === 0xffe1 && offset + 10 <= view.byteLength && view.getUint32(offset + 4) === 0x45786966) {
      const tiff = offset + 10
      if (tiff + 8 > view.byteLength) return 1
      const little = view.getUint16(tiff) === 0x4949
      const ifd = tiff + view.getUint32(tiff + 4, little)
      if (ifd + 2 > view.byteLength) return 1
      const entries = view.getUint16(ifd, little)
      for (let i = 0; i < entries; i++) {
        const entry = ifd + 2 + i * 12
        if (entry + 12 > view.byteLength) return 1
        if (view.getUint16(entry, little) === 0x0112) {
          const value = view.getUint16(entry + 8, little)
          return value >= 1 && value <= 8 ? value : 1
        }
      }
      return 1
    }
    if (marker === 0xffda) return 1 // empieza la imagen: ya no hay más metadatos
    offset += 2 + size
  }
  return 1
}

const ROTATION_BY_ORIENTATION = { 3: 180, 6: 90, 8: 270 }

const A4 = [595.28, 841.89]
const MARGINS = { none: 0, small: 20, large: 40 }

/**
 * Convierte imágenes JPG/PNG en un PDF (una imagen por página).
 * @param {{ bytes: Uint8Array, kind: 'jpeg'|'png' }[]} images
 * @param {{ pageSize?: 'fit'|'a4', orientation?: 'auto'|'portrait'|'landscape', margin?: 'none'|'small'|'large' }} options
 */
export async function imagesToPdf(images, { pageSize = 'a4', orientation = 'auto', margin = 'small' } = {}) {
  if (!images.length) throw new PdfError('Añade al menos una imagen.', 'few')
  const out = await newDocument()
  const gap = MARGINS[margin] ?? 0

  for (const { bytes, kind, name } of images) {
    let img
    try {
      img = kind === 'png' ? await out.embedPng(bytes) : await out.embedJpg(bytes)
    } catch {
      throw new PdfError(`No se pudo leer la imagen «${name ?? ''}». Puede estar dañada.`, 'image')
    }
    const rotation = kind === 'jpeg' ? ROTATION_BY_ORIENTATION[readJpegOrientation(bytes)] ?? 0 : 0
    const turned = rotation === 90 || rotation === 270
    // Tamaño de la imagen tal y como se ve (en puntos: 1 px ≈ 0,75 pt a 96 ppp)
    const viewW = (turned ? img.height : img.width) * 0.75
    const viewH = (turned ? img.width : img.height) * 0.75

    let pageW
    let pageH
    if (pageSize === 'fit') {
      pageW = viewW + gap * 2
      pageH = viewH + gap * 2
    } else {
      const landscape = orientation === 'landscape' || (orientation === 'auto' && viewW > viewH)
      ;[pageW, pageH] = landscape ? [A4[1], A4[0]] : A4
    }

    // Escala para que quepa dentro de los márgenes sin deformarse (nunca se amplía)
    const scale = Math.min(1, (pageW - gap * 2) / viewW, (pageH - gap * 2) / viewH)
    const boxW = viewW * scale
    const boxH = viewH * scale
    const boxX = (pageW - boxW) / 2
    const boxY = (pageH - boxH) / 2
    // Ancho y alto de la imagen sin girar
    const w = turned ? boxH : boxW
    const h = turned ? boxW : boxH

    const page = out.addPage([pageW, pageH])
    const placement = {
      0: { x: boxX, y: boxY },
      90: { x: boxX, y: boxY + boxH }, // girada 90° en sentido horario
      180: { x: boxX + boxW, y: boxY + boxH },
      270: { x: boxX + boxW, y: boxY },
    }[rotation]
    page.drawImage(img, { ...placement, width: w, height: h, rotate: degrees(-rotation) })
  }
  return out.save()
}
