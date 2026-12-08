import { useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'

/** Botón que copia un texto al portapapeles y confirma con "¡Copiado!". */
export default function CopyButton({ text, label = 'Copiar', className = '' }) {
  const [status, setStatus] = useState('idle') // idle | copied | error

  useEffect(() => {
    if (status === 'idle') return
    const t = setTimeout(() => setStatus('idle'), 2000)
    return () => clearTimeout(t)
  }, [status])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('copied')
    } catch {
      setStatus('error')
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      disabled={!text}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 ${className}`}
    >
      {status === 'copied' ? <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
      <span aria-live="polite">{status === 'copied' ? '¡Copiado!' : status === 'error' ? 'No se pudo copiar' : label}</span>
    </button>
  )
}
