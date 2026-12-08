import { useCallback, useEffect, useState } from 'react'
import { getPageCount } from '../services/pdf/pdfOps.js'
import { openPdf } from '../services/pdf/pdfRender.js'

/**
 * Carga un PDF elegido por el usuario: lo valida, cuenta sus páginas
 * y lo prepara para dibujar miniaturas. Todo en memoria del navegador.
 */
export default function usePdfFile() {
  const [item, setItem] = useState(null) // { file, name, size, bytes, pageCount, doc }
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async (accepted) => {
    const { file, name, size } = accepted
    setLoading(true)
    setError('')
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      const pageCount = await getPageCount(bytes, `«${name}»`)
      const doc = await openPdf(bytes, `«${name}»`)
      setItem({ file, name, size, bytes, pageCount, doc })
    } catch (err) {
      setItem(null)
      setError(err?.name === 'PdfError' ? err.message : `No se pudo abrir «${name}».`)
    } finally {
      setLoading(false)
    }
  }, [])

  const clear = useCallback(() => {
    setItem(null)
    setError('')
  }, [])

  // Liberamos la memoria de pdf.js al cambiar de archivo o salir de la página
  useEffect(() => () => void item?.doc?.loadingTask?.destroy(), [item])

  return { item, loading, error, load, clear }
}
