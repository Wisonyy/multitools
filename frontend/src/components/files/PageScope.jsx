import Field from '../ui/Field.jsx'
import { parseRanges } from '../../services/pdf/pageRanges.js'

/**
 * Calcula a qué páginas se aplica un cambio.
 * Devuelve { pages: índices base 0 ordenados y sin repetir (o undefined = todas), error }.
 */
export function resolveScope(scope, ranges, pageCount) {
  if (scope === 'all') return { pages: undefined, error: null }
  if (!ranges.trim()) return { pages: [], error: 'Escribe las páginas, por ejemplo: 1-3, 5' }
  const parsed = parseRanges(ranges, pageCount)
  if (parsed.error) return { pages: [], error: parsed.error }
  return { pages: [...new Set(parsed.groups.flat())].sort((a, b) => a - b), error: null }
}

/** Selector «todas las páginas» / «solo estas páginas». */
export default function PageScope({ scope, onScope, ranges, onRanges, error, pageCount }) {
  const option = (value, label) => (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
      <input type="radio" name="page-scope" value={value} checked={scope === value} onChange={() => onScope(value)} className="h-4 w-4 accent-brand-600" />
      {label}
    </label>
  )
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-slate-700">Páginas</legend>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {option('all', `Todas (${pageCount})`)}
        {option('some', 'Solo algunas')}
      </div>
      {scope === 'some' && (
        <Field
          className="mt-3"
          label="¿Cuáles?"
          value={ranges}
          onChange={(e) => onRanges(e.target.value)}
          placeholder={`Ej. 1-3, 5, 8-${pageCount}`}
          autoComplete="off"
          error={error}
          hint="Separa con comas. «8-» significa de la 8 al final."
        />
      )}
    </fieldset>
  )
}
