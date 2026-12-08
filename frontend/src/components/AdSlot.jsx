import { useEffect, useRef } from 'react'

/**
 * Espacio publicitario preparado para Google AdSense.
 *
 * - Si VITE_ADSENSE_CLIENT NO está configurado (aún no hay aprobación):
 *     · en desarrollo se ve un recuadro gris que indica dónde irá el anuncio;
 *     · en producción no se muestra NADA (no simulamos anuncios).
 * - Cuando AdSense apruebe el sitio, basta con poner el ID en .env.local
 *   (o en Vercel) y pasar el "slot" de cada bloque de anuncio.
 */
const ADSENSE_CLIENT = import.meta.env.VITE_ADSENSE_CLIENT
let scriptLoaded = false

function loadAdSenseScript() {
  if (scriptLoaded || !ADSENSE_CLIENT) return
  const s = document.createElement('script')
  s.async = true
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`
  s.crossOrigin = 'anonymous'
  document.head.appendChild(s)
  scriptLoaded = true
}

export default function AdSlot({ slot, className = '', label = 'Espacio publicitario' }) {
  const pushed = useRef(false)
  const active = Boolean(ADSENSE_CLIENT && slot)

  useEffect(() => {
    if (!active || pushed.current) return
    loadAdSenseScript()
    try {
      ;(window.adsbygoogle = window.adsbygoogle || []).push({})
      pushed.current = true
    } catch {
      // Si un bloqueador de anuncios lo impide, simplemente no se muestra nada.
    }
  }, [active])

  if (active) {
    return (
      <div className={className}>
        <ins
          className="adsbygoogle block"
          data-ad-client={ADSENSE_CLIENT}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    )
  }

  if (import.meta.env.DEV) {
    return (
      <div
        className={`grid min-h-24 place-items-center rounded-xl border-2 border-dashed border-slate-200 text-xs text-slate-400 ${className}`}
        aria-hidden="true"
      >
        {label} (solo visible en desarrollo)
      </div>
    )
  }

  return null
}
