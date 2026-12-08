import { useId } from 'react'

/**
 * Campo de formulario con etiqueta, ayuda y mensaje de error.
 * suffix (opcional): texto fijo a la derecha, p. ej. "%" o "€".
 * Todo lo demás (type, value, onChange, min, max…) se pasa al <input>.
 */
export default function Field({ label, hint, error, suffix, className = '', ...inputProps }) {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`w-full rounded-xl border bg-white px-4 py-3 text-slate-800 shadow-sm outline-none transition focus:ring-4 ${
            error
              ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-100'
              : 'border-slate-200 focus:border-brand-400 focus:ring-brand-100'
          } ${suffix ? 'pr-10' : ''}`}
          {...inputProps}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-slate-400">{suffix}</span>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-rose-600" role="alert">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-slate-500">{hint}</p>
      ) : null}
    </div>
  )
}
