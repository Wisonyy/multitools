import { RefreshCw, ShieldCheck } from 'lucide-react'
import CopyButton from '../../../components/ui/CopyButton.jsx'
import { strengthLabel } from './passwordUtils.js'

const strengthColors = ['', 'bg-rose-500', 'bg-amber-500', 'bg-emerald-500', 'bg-emerald-600']

/** Colorea números y símbolos para que la contraseña sea más fácil de leer. */
function ColoredPassword({ value }) {
  return (
    <>
      {[...value].map((c, i) => (
        <span key={i} className={/[0-9]/.test(c) ? 'text-brand-600' : /[a-zA-Z]/.test(c) ? '' : 'text-amber-600'}>{c}</span>
      ))}
    </>
  )
}

/** Lista de contraseñas con botón Copiar en cada una. */
export function PasswordList({ passwords }) {
  return (
    <ul className="space-y-2" aria-live="polite">
      {passwords.map((p, i) => (
        <li key={i} className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200">
          <code className="flex-1 font-mono text-lg break-all text-slate-900 sm:text-xl" aria-label={`Contraseña ${i + 1}`}>
            <ColoredPassword value={p} />
          </code>
          <CopyButton text={p} />
        </li>
      ))}
    </ul>
  )
}

/** Barra de seguridad de 4 niveles según los bits de entropía. */
export function StrengthMeter({ bits, note }) {
  const strength = strengthLabel(bits)
  return (
    <div className="mt-4">
      <div className="flex gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((lvl) => (
          <span key={lvl} className={`h-2 flex-1 rounded-full ${lvl <= strength.level ? strengthColors[strength.level] : 'bg-slate-200'}`} />
        ))}
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-slate-600">
        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        Seguridad: <strong>{strength.label}</strong> <span className="text-slate-400">· ~{bits} bits de entropía{note ? ` ${note}` : ''}</span>
      </p>
    </div>
  )
}

/** Botones "Generar otra(s)" y "Copiar todas". */
export function GenerateActions({ onGenerate, passwords }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <button
        type="button"
        onClick={onGenerate}
        className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" /> Generar otra{passwords.length > 1 ? 's' : ''}
      </button>
      {passwords.length > 1 && <CopyButton text={passwords.join('\n')} label="Copiar todas" className="py-2.5" />}
    </div>
  )
}

/** Desplegable numérico pequeño (cantidad, nº de dígitos…). */
export function NumberSelect({ id, label, value, onChange, from, to }) {
  return (
    <div className="flex items-center justify-between gap-3 sm:justify-start">
      <label htmlFor={id} className="text-sm font-medium text-slate-700">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
      >
        {Array.from({ length: to - from + 1 }, (_, i) => from + i).map((n) => (
          <option key={n} value={n}>{n}</option>
        ))}
      </select>
    </div>
  )
}


// La casilla es común a varias herramientas
export { default as Checkbox } from '../../../components/ui/Checkbox.jsx'
