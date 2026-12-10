import { useEffect, useState } from 'react'
import { extractPages } from '../services/pdf/pdfOps.js'
import { renderThumbnail } from '../services/pdf/pdfRender.js'

/**
 * Vista previa real de una página con los cambios aplicados.
 *
 * Copia solo esa página, le aplica `transform` (la misma función que usará el resultado final)
 * y la dibuja. Así lo que se ve es exactamente lo que se descargará.
 * Espera un momento tras cada cambio para no recalcular en cada pulsación de tecla.
 *
 * @param {Uint8Array | undefined} bytes - PDF original
 * @param {number} pageIndex - página a mostrar (base 0)
 * @param {(onePageBytes: Uint8Array) => Promise<Uint8Array>} transform
 * @param {unknown[]} deps - opciones de las que depende `transform`
 */
export default function useLivePreview(bytes, pageIndex, transform, deps, { width = 420, delay = 350 } = {}) {
  const [state, setState] = useState({ url: '', busy: false, error: '' })

  useEffect(() => {
    if (!bytes) return undefined
    let cancelled = false
    setState((s) => ({ ...s, busy: true }))
    const timer = setTimeout(async () => {
      try {
        const page = await extractPages(bytes, [pageIndex])
        const changed = await transform(page)
        const url = await renderThumbnail(changed, { width })
        if (!cancelled) setState({ url, busy: false, error: '' })
      } catch (err) {
        if (!cancelled) setState((s) => ({ ...s, busy: false, error: err?.name === 'PdfError' ? err.message : 'No se pudo generar la vista previa.' }))
      }
    }, delay)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bytes, pageIndex, width, delay, ...deps])

  return state
}
