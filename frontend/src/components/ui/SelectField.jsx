import { useId } from 'react'
import { ChevronDown } from 'lucide-react'

/**
 * Desplegable con etiqueta.
 * options: [{ value, label }]. El resto de props se pasa al <select>.
 */
export default function SelectField({ label, options, className = '', ...selectProps }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <div className="relative">
        <select
          id={id}
          className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pr-10 pl-4 text-slate-800 shadow-sm outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
          {...selectProps}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      </div>
    </div>
  )
}
