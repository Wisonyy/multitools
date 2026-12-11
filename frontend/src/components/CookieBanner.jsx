import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cookie } from 'lucide-react'
import { GTM_ID, OPEN_SETTINGS_EVENT, getChoice, setChoice } from '../services/consent.js'

/**
 * Aviso de cookies. Solo aparece si Tag Manager está configurado (VITE_GTM_ID)
 * y el visitante aún no ha elegido, o si pulsa «Configurar cookies» en el pie.
 * «Aceptar» y «Rechazar» tienen el mismo peso: rechazar debe ser igual de fácil.
 */
export default function CookieBanner() {
  const [open, setOpen] = useState(() => Boolean(GTM_ID) && getChoice() === null)
  const [current, setCurrent] = useState(() => getChoice())

  useEffect(() => {
    if (!GTM_ID) return undefined
    const show = () => {
      setCurrent(getChoice())
      setOpen(true)
    }
    window.addEventListener(OPEN_SETTINGS_EVENT, show)
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, show)
  }, [])

  if (!open) return null

  const choose = (choice) => {
    setChoice(choice)
    setCurrent(choice)
    setOpen(false)
  }

  return (
    <section
      role="dialog"
      aria-labelledby="cookie-banner-title"
      aria-describedby="cookie-banner-text"
      className="fixed inset-x-0 bottom-0 z-50 p-3 sm:p-4"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:flex-row sm:items-center">
        <Cookie className="hidden h-8 w-8 shrink-0 text-brand-600 sm:block" aria-hidden="true" />
        <div className="flex-1 text-sm text-slate-600">
          <h2 id="cookie-banner-title" className="font-semibold text-slate-900">¿Aceptas cookies de medición y publicidad?</h2>
          <p id="cookie-banner-text" className="mt-1 leading-relaxed">
            Con tu permiso usamos herramientas de Google para saber cuántas personas visitan la web y para
            mostrar anuncios, que pueden ser personalizados y nos ayudan a mantenerla gratis. Si las rechazas,
            todo funciona igual y sin anuncios. Tus archivos nunca se comparten.{' '}
            <Link to="/cookies" className="font-medium text-brand-700 underline">Más información</Link>
            {current && (
              <span className="mt-1 block text-xs text-slate-400">
                Elección actual: {current === 'granted' ? 'aceptadas' : 'rechazadas'}.
              </span>
            )}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => choose('denied')}
            className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none"
          >
            Rechazar
          </button>
          <button
            type="button"
            onClick={() => choose('granted')}
            className="flex-1 rounded-lg border border-slate-900 bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 sm:flex-none"
          >
            Aceptar
          </button>
        </div>
      </div>
    </section>
  )
}
