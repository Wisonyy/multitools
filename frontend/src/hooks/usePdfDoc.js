import { useEffect, useState } from 'react'
import { openPdf } from '../services/pdf/pdfRender.js'

/**
 * Abre unos bytes PDF (o un File) con pdf.js para dibujar sus páginas
 * y libera la memoria al dejar de usarse.
 */
export default function usePdfDoc(source) {
  const [state, setState] = useState({ doc: null, error: '' })

  useEffect(() => {
    if (!source) return
    let cancelled = false
    let opened = null
    ;(async () => {
      try {
        const bytes = source instanceof Uint8Array ? source : new Uint8Array(await source.arrayBuffer())
        const doc = await openPdf(bytes)
        if (cancelled) return void doc.loadingTask.destroy()
        opened = doc
        setState({ doc, error: '' })
      } catch (err) {
        if (!cancelled) setState({ doc: null, error: err?.message || 'No se pudo mostrar la vista previa.' })
      }
    })()
    return () => {
      cancelled = true
      opened?.loadingTask.destroy()
      setState({ doc: null, error: '' })
    }
  }, [source])

  return state
}
