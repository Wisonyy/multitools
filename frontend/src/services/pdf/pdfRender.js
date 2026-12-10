/**
 * Dibujo de páginas PDF en el navegador con pdf.js (Mozilla).
 * Se usa para las miniaturas y para convertir PDF a imagen.
 * pdf.js solo interpreta el documento para dibujarlo: no ejecuta su JavaScript.
 */
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { PdfError } from './pdfOps.js'

// «?v=2»: el 10-12-2026 el hosting sirvió este archivo como text/plain y algunos navegadores
// guardaron esa copia rota en caché; con otra URL todos lo descargan de nuevo.
GlobalWorkerOptions.workerSrc = `${workerUrl}?v=2`

/** Límite de píxeles por imagen para no agotar la memoria del navegador (≈ 6000 × 6000). */
export const MAX_PIXELS = 36_000_000

/** Abre un PDF para dibujarlo. Copia los bytes porque pdf.js se queda con el búfer original. */
export async function openPdf(bytes, name = 'El archivo') {
  try {
    return await getDocument({ data: bytes.slice(), enableXfa: false, stopAtErrors: false }).promise
  } catch (err) {
    if (err?.name === 'PasswordException') {
      throw new PdfError(`${name} está protegido con contraseña. Quítale la protección antes de usarlo.`, 'encrypted')
    }
    if (err?.name === 'InvalidPDFException' || err?.name === 'FormatError') {
      throw new PdfError(`${name} está dañado o no es un PDF válido.`, 'invalid')
    }
    // Otro fallo (p. ej. no se pudo cargar el lector de PDF): no es culpa del archivo
    console.error('No se pudo abrir el PDF con pdf.js:', err)
    throw new PdfError('No se pudo abrir el lector de PDF. Recarga la página e inténtalo de nuevo.', 'reader')
  }
}

/**
 * Dibuja una página en un canvas.
 * @param {import('pdfjs-dist').PDFDocumentProxy} doc
 * @param {number} pageNumber - desde 1
 * @param {{ scale?: number, width?: number, rotation?: number, canvas?: HTMLCanvasElement, background?: string }} opts
 */
export async function renderPage(doc, pageNumber, { scale, width, rotation = 0, canvas, background = '#ffffff' } = {}) {
  const page = await doc.getPage(pageNumber)
  const totalRotation = (page.rotate + rotation) % 360
  const base = page.getViewport({ scale: 1, rotation: totalRotation })
  let finalScale = scale ?? (width ? width / base.width : 1)
  // Si la imagen fuera enorme, reducimos la escala para que el navegador pueda con ella
  const pixels = base.width * base.height * finalScale * finalScale
  if (pixels > MAX_PIXELS) finalScale *= Math.sqrt(MAX_PIXELS / pixels)

  const viewport = page.getViewport({ scale: finalScale, rotation: totalRotation })
  const target = canvas ?? document.createElement('canvas')
  target.width = Math.max(1, Math.floor(viewport.width))
  target.height = Math.max(1, Math.floor(viewport.height))
  const context = target.getContext('2d', { alpha: false })
  await page.render({ canvas: target, canvasContext: context, viewport, background }).promise
  page.cleanup()
  return target
}

/** Convierte un canvas en bytes de imagen (JPG o PNG). */
export function canvasToBytes(canvas, mime = 'image/jpeg', quality = 0.9) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) return reject(new PdfError('No se pudo crear la imagen. Prueba con una resolución menor.', 'render'))
        resolve(new Uint8Array(await blob.arrayBuffer()))
      },
      mime,
      quality,
    )
  })
}

/**
 * Miniatura de la primera página como imagen (data URL).
 * Abre el PDF, dibuja la página y lo cierra enseguida para no ocupar memoria.
 */
export async function renderThumbnail(bytes, { width = 200, pageNumber = 1 } = {}) {
  const doc = await openPdf(bytes)
  try {
    const canvas = await renderPage(doc, pageNumber, { width })
    const url = canvas.toDataURL('image/jpeg', 0.82)
    canvas.width = canvas.height = 0
    return url
  } finally {
    doc.loadingTask.destroy()
  }
}
