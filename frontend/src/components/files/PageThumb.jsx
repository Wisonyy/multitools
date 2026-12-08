import { useEffect, useRef, useState } from 'react'
import { renderPage } from '../../services/pdf/pdfRender.js'

/**
 * Miniatura de una página PDF. Solo se dibuja cuando aparece en pantalla,
 * para que los documentos largos no bloqueen el navegador.
 */
export default function PageThumb({ doc, pageNumber, rotation = 0, width = 150, className = '' }) {
  const holderRef = useRef(null)
  const canvasRef = useRef(null)
  const [visible, setVisible] = useState(false)
  const [state, setState] = useState('loading')

  useEffect(() => {
    const el = holderRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '200px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!visible || !doc) return
    let cancelled = false
    const offscreen = document.createElement('canvas')
    renderPage(doc, pageNumber, { width: width * 2, canvas: offscreen }) // ×2 para pantallas nítidas
      .then(() => {
        if (cancelled || !canvasRef.current) return
        const target = canvasRef.current
        target.width = offscreen.width
        target.height = offscreen.height
        target.getContext('2d').drawImage(offscreen, 0, 0)
        setState('ready')
      })
      .catch(() => !cancelled && setState('error'))
    return () => {
      cancelled = true
    }
  }, [visible, doc, pageNumber, width])

  return (
    <div ref={holderRef} className={`grid aspect-[3/4] place-items-center overflow-hidden ${className}`}>
      <canvas
        ref={canvasRef}
        aria-label={`Página ${pageNumber}`}
        role="img"
        className={`max-h-full max-w-full bg-white shadow-sm ring-1 ring-slate-200 transition-transform duration-200 ${state === 'ready' ? '' : 'hidden'}`}
        style={{ transform: `rotate(${rotation}deg)`, scale: rotation % 180 ? '0.75' : '1' }}
      />
      {state === 'loading' && <div className="h-3/4 w-3/5 animate-pulse rounded bg-slate-200" aria-hidden="true" />}
      {state === 'error' && <span className="px-2 text-center text-xs text-slate-400">Vista previa no disponible</span>}
    </div>
  )
}
