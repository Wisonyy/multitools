import { Plus, X } from 'lucide-react'
import { formatNumber } from '../../../utils/numbers.js'

export const newEval = (name = '') => ({ id: crypto.randomUUID(), name, grade: '', weight: '' })
export const newUnit = (n) => ({ id: crypto.randomUUID(), name: `Unidad ${n}`, weight: '', evals: [newEval('Examen'), newEval('Evaluación continua')] })
/** Punto de partida: 3 unidades, como en muchos sílabos. Los % los pone el estudiante. */
export const startUnits = () => [1, 2, 3].map(newUnit)

const inputClass = (error) => `w-full rounded-xl border bg-white px-3 py-2.5 text-sm ${error ? 'border-rose-400' : 'border-slate-200'}`

function Percent({ label, value, onChange, error }) {
  return (
    <div>
      <div className="relative">
        <input aria-label={label} aria-invalid={Boolean(error)} inputMode="decimal" placeholder="%" value={value} onChange={(e) => onChange(e.target.value)} className={`${inputClass(error)} pr-7`} />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-400">%</span>
      </div>
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  )
}

/** Editor de un curso por unidades: cada unidad con su % y sus evaluaciones con su % dentro de la unidad. */
export default function UnitsEditor({ units, setUnits, result }) {
  const updateUnit = (id, patch) => setUnits((list) => list.map((u) => (u.id === id ? { ...u, ...patch } : u)))
  const updateEval = (unitId, evalId, patch) =>
    setUnits((list) => list.map((u) => (u.id === unitId ? { ...u, evals: u.evals.map((e) => (e.id === evalId ? { ...e, ...patch } : e)) } : u)))

  return (
    <div className="space-y-4">
      {units.map((unit, u) => {
        const err = result.errors[u] ?? { evals: {} }
        const info = result.units[u]
        return (
          <section key={unit.id} className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200" aria-label={unit.name || `Unidad ${u + 1}`}>
            <div className="flex items-start gap-2">
              <input
                aria-label={`Nombre de la unidad ${u + 1}`}
                value={unit.name}
                maxLength={40}
                onChange={(e) => updateUnit(unit.id, { name: e.target.value })}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800"
              />
              <div className="w-28">
                <Percent label={`Peso de la unidad ${u + 1}`} value={unit.weight} onChange={(weight) => updateUnit(unit.id, { weight })} error={err.weight} />
              </div>
              <button
                type="button"
                onClick={() => setUnits((list) => (list.length > 1 ? list.filter((x) => x.id !== unit.id) : list))}
                disabled={units.length === 1}
                aria-label={`Quitar la unidad ${u + 1}`}
                className="rounded-lg p-2.5 text-slate-400 hover:bg-slate-200 hover:text-rose-600 disabled:opacity-30"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {info?.average !== null && info?.average !== undefined
                ? `Promedio de la unidad: ${formatNumber(info.average)}${info.complete ? '' : ` (con el ${formatNumber(info.evaluated)} % calificado)`}`
                : 'Peso de la unidad en la nota final y, debajo, sus evaluaciones con su % dentro de la unidad.'}
            </p>

            <ul className="mt-3 space-y-2">
              {unit.evals.map((ev, e) => {
                const evErr = err.evals?.[e] ?? {}
                return (
                  <li key={ev.id} className="grid grid-cols-[1fr_90px_90px_auto] items-start gap-2">
                    <input aria-label={`Evaluación ${e + 1} de la unidad ${u + 1}`} placeholder="Ej. Práctica" value={ev.name} maxLength={40} onChange={(x) => updateEval(unit.id, ev.id, { name: x.target.value })} className={inputClass()} />
                    <div>
                      <input aria-label={`Nota de la evaluación ${e + 1} de la unidad ${u + 1}`} aria-invalid={Boolean(evErr.grade)} inputMode="decimal" placeholder="Nota" value={ev.grade} onChange={(x) => updateEval(unit.id, ev.id, { grade: x.target.value })} className={inputClass(evErr.grade)} />
                      {evErr.grade && <p className="mt-1 text-xs text-rose-600">{evErr.grade}</p>}
                    </div>
                    <Percent label={`Peso de la evaluación ${e + 1} de la unidad ${u + 1}`} value={ev.weight} onChange={(weight) => updateEval(unit.id, ev.id, { weight })} error={evErr.weight} />
                    <button
                      type="button"
                      onClick={() => updateUnit(unit.id, { evals: unit.evals.length > 1 ? unit.evals.filter((x) => x.id !== ev.id) : [newEval()] })}
                      aria-label={`Quitar la evaluación ${e + 1} de la unidad ${u + 1}`}
                      className="rounded-lg p-2.5 text-slate-400 hover:bg-slate-200 hover:text-rose-600"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
            </ul>
            {err.sum && <p className="mt-2 text-xs text-rose-600" role="alert">{err.sum}</p>}
            <button
              type="button"
              onClick={() => updateUnit(unit.id, { evals: [...unit.evals, newEval()] })}
              disabled={unit.evals.length >= 15}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Añadir evaluación
            </button>
          </section>
        )
      })}
      <button
        type="button"
        onClick={() => setUnits((list) => [...list, newUnit(list.length + 1)])}
        disabled={units.length >= 8}
        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-40"
      >
        <Plus className="h-4 w-4" aria-hidden="true" /> Añadir unidad
      </button>
    </div>
  )
}
