import { useCallback, useEffect, useRef, useState } from 'react'
import { assignHeadings } from '../services/document/layout.js'
import { extractDocument } from '../services/document/pdfToDocument.js'
import { recognizeImage, recognizePdfPage, releaseOcr } from '../services/document/ocr.js'

/**
 * Extrae el contenido de un PDF (o una imagen) como documento, con OCR opcional,
 * mostrando el progreso y permitiendo cancelar.
 */
export default function useDocumentExtraction() {
  const [progress, setProgress] = useState(null) // { page, pageCount, stage, progress } o null
  const abortRef = useRef(null)

  // Al salir de la herramienta liberamos el motor de OCR (ocupa memoria)
  useEffect(() => () => {
    abortRef.current?.abort()
    releaseOcr()
  }, [])

  const cancel = useCallback(() => abortRef.current?.abort(), [])

  /** @param {{ doc?: object, image?: File }} source */
  const run = useCallback(async (source, { ocr = true, langs = 'spa', images = true, pages } = {}) => {
    const controller = new AbortController()
    abortRef.current = controller
    setProgress({ page: 1, pageCount: 1, stage: 'text', progress: 0 })
    try {
      if (source.image) {
        const bitmap = await createImageBitmap(source.image)
        const canvas = document.createElement('canvas')
        const scale = Math.min(1, 3000 / Math.max(bitmap.width, bitmap.height))
        canvas.width = Math.round(bitmap.width * scale)
        canvas.height = Math.round(bitmap.height * scale)
        canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        bitmap.close()
        setProgress({ page: 1, pageCount: 1, stage: 'ocr', progress: 0 })
        // Una foto de un folio A4 mide ~595 puntos de ancho: estimamos la escala para el tamaño de letra
        const blocks = await recognizeImage(canvas, { langs, scale: canvas.width / 595, onProgress: (p) => setProgress((s) => ({ ...s, progress: p })) })
        canvas.width = canvas.height = 0
        return { ...assignHeadings({ pages: [{ ocr: true, blocks }] }), ocrPages: 1, scannedPages: 1 }
      }
      return await extractDocument(source.doc, {
        images,
        pages,
        signal: controller.signal,
        onProgress: setProgress,
        recognizePage: ocr
          ? (n, onPageProgress) => {
              if (controller.signal.aborted) throw new DOMException('Cancelado', 'AbortError')
              return recognizePdfPage(source.doc, n, { langs, onProgress: onPageProgress })
            }
          : undefined,
      })
    } finally {
      setProgress(null)
      abortRef.current = null
    }
  }, [])

  return { run, cancel, progress, busy: progress !== null }
}

/** Texto para el botón mientras trabaja. */
export function extractionLabel(progress) {
  if (!progress) return ''
  const pages = progress.pageCount > 1 ? `Página ${progress.page} de ${progress.pageCount} · ` : ''
  return progress.stage === 'ocr' ? `${pages}reconociendo texto ${Math.round(progress.progress * 100)} %` : `${pages}leyendo…`
}
