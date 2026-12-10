import { ChevronLeft, ChevronRight } from 'lucide-react'
import Field from '../ui/Field.jsx'
import PageThumb from './PageThumb.jsx'
import { parseRanges } from '../../services/pdf/pageRanges.js'

/**
 * Calcula a qué páginas se aplica un cambio.
 * scope: 'all' (todas), 'one' (una página: `single`, desde 1) o 'some' (rangos escritos).
 * Devuelve { pages: índices base 0 ordenados y sin repetir (o undefined = todas), error }.
 */
export function resolveScope(scope, ranges, pageCount, single = 1) {
  if (scope === 'all') return { pages: undefined, error: null }
  if (scope === 'one') {
    const n = Number(single)
    if (!Number.isInteger(n) || n < 1 || n > pageCount) return { pages: [], error: `Elige una página entre 1 y ${pageCount}.` }
    return { pages: [n - 1], error: null }
  }
  if (!ranges.trim()) return { pages: [], error: 'Escribe las páginas, por ejemplo: 1-3, 5' }
  const parsed = parseRanges(ranges, pageCount)
  if (parsed.error) return { pages: [], error: parsed.error }
  return { pages: [...new Set(parsed.groups.flat())].sort((a, b) => a - b), error: null }
}

/**
 * Selector «todas las páginas» / «una página» / «solo algunas».
 * La opción «Una página» solo aparece si se pasan `single` y `onSingle`;
 * con `doc` (pdf.js) se muestra además la miniatura de la página elegida.
 */
export default function PageScope({ scope, onScope, ranges, onRanges, error, pageCount, single, onSingle, doc, disabled = false }) {
  const withSingle = onSingle !== undefined
  const option = (value, label) => (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
      <input type="radio" name="page-scope" value={value} checked={scope === value} onChange={() => onScope(value)} disabled={disabled} className="h-4 w-4 accent-brand-600" />
      {label}
    </label>
  )
  const current = Number(single)
  const valid = Number.isInteger(current) && current >= 1 && current <= pageCount
  const step = (delta) => onSingle(String(Math.min(pageCount, Math.max(1, (valid ? current : 1) + delta))))

  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2 text-sm font-medium text-slate-700">Páginas</legend>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {option('all', `Todas (${pageCount})`)}
        {withSingle && option('one', 'Una página')}
        {option('some', withSingle ? 'Varias páginas' : 'Solo algunas')}
      </div>

      {scope === 'one' && withSingle && (
        <div className="mt-3 flex items-end gap-4">
          <div>
            <span className="mb-1.5 block text-sm font-medium text-slate-700" id="single-page-label">¿Qué página?</span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => step(-1)} disabled={valid && current <= 1} aria-label="Página anterior" className="rounded-lg p-2.5 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40">
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <input
                type="number"
                min={1}
                max={pageCount}
                inputMode="numeric"
                value={single}
                onChange={(e) => onSingle(e.target.value)}
                aria-labelledby="single-page-label"
                aria-invalid={Boolean(error)}
                className="w-20 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-center text-slate-800 shadow-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
              />
              <button type="button" onClick={() => step(1)} disabled={valid && current >= pageCount} aria-label="Página siguiente" className="rounded-lg p-2.5 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40">
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="text-sm text-slate-500">de {pageCount}</span>
            </div>
            {error && <p className="mt-1.5 text-sm text-rose-600" role="alert">{error}</p>}
          </div>
          {doc && valid && <PageThumb key={current} doc={doc} pageNumber={current} width={90} className="w-20" />}
        </div>
      )}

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
