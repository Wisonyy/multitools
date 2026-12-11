import { useEffect, useRef } from 'react'
import { ADSENSE_CLIENT, adsAllowed, loadAdSense } from '../services/consent.js'

/**
 * Espacio publicitario preparado para Google AdSense.
 *
 * - Hoy la web usa anuncios AUTOMÁTICOS (los coloca Google; ver services/consent.js), así que
 *   estos bloques no tienen «slot» y no muestran nada. Para un bloque fijo, crea la unidad
 *   en AdSense y pasa su ID en `slot`.
 * - Solo se rellena si el visitante aceptó las cookies; si no, no se muestra NADA.
 * - En desarrollo se ve un recuadro gris que indica dónde irá el anuncio (no simulamos anuncios).
 */

export default function AdSlot({ slot, className = '', label = 'Espacio publicitario' }) {
  const pushed = useRef(false)
  const active = Boolean(slot) && adsAllowed()

  useEffect(() => {
    if (!active || pushed.current) return
    loadAdSense(ADSENSE_CLIENT)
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
