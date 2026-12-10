import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, CloudUpload, X } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth.jsx'
import { saveFile } from '../../services/account.js'
import GoogleSignIn from './GoogleSignIn.jsx'

/**
 * Botón «Guardar en mi cuenta». Solo sube el archivo si el usuario lo pulsa.
 * No aparece si las cuentas no están activadas en el servidor.
 * @param {{ name: string, getFile: () => Promise<{ data: Uint8Array|Blob, mime: string }> | { data, mime }, compact?: boolean }} props
 */
export default function SaveToAccount({ name, getFile, compact = false }) {
  const { enabled, loading, user } = useAuth()
  const { slug } = useParams()
  const [state, setState] = useState('idle') // idle | saving | saved
  const [error, setError] = useState('')
  const [asking, setAsking] = useState(false)

  if (loading || !enabled) return null

  const save = async () => {
    setState('saving')
    setError('')
    try {
      const { data, mime } = await getFile()
      await saveFile({ name, data, mime, tool: slug })
      setState('saved')
    } catch (err) {
      setError(err?.name === 'ApiError' ? err.message : 'No se pudo guardar el archivo.')
      setState('idle')
    }
  }

  const size = compact ? 'px-2 py-1.5 text-xs' : 'px-4 py-2 text-sm'
  return (
    <span className="inline-flex flex-col">
      {state === 'saved' ? (
        <Link to="/cuenta" className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold text-emerald-700 hover:bg-emerald-50 ${size}`}>
          <Check className="h-4 w-4" aria-hidden="true" /> Guardado · Ver mis archivos
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => (user ? save() : setAsking(true))}
          disabled={state === 'saving'}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg bg-white font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-60 ${size}`}
        >
          <CloudUpload className="h-4 w-4" aria-hidden="true" />
          {state === 'saving' ? 'Guardando…' : compact ? 'Guardar' : 'Guardar en mi cuenta'}
        </button>
      )}
      {error && <span className="mt-1 max-w-xs text-xs text-rose-600" role="alert">{error}</span>}
      {asking && (
        <SignInDialog
          onClose={() => setAsking(false)}
          onDone={() => {
            setAsking(false)
            save()
          }}
        />
      )}
    </span>
  )
}

function SignInDialog({ onClose, onDone }) {
  const ref = useRef(null)
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label="Iniciar sesión para guardar"
      className="m-auto w-[min(26rem,92vw)] rounded-2xl bg-white p-6 text-left shadow-2xl backdrop:bg-ink/60"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">Guarda tus archivos 5 días</h2>
        <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Cerrar">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <p className="mt-2 text-sm text-slate-600">
        Inicia sesión con tu cuenta de Google para guardar este archivo y descargarlo desde cualquier dispositivo. Se borra
        automáticamente a los 5 días.
      </p>
      <div className="mt-5">
        <GoogleSignIn onDone={onDone} />
      </div>
      <p className="mt-4 text-xs text-slate-500">
        Solo usamos tu nombre y tu correo. <Link to="/privacidad" className="underline" onClick={onClose}>Política de privacidad</Link>
      </p>
    </dialog>
  )
}
