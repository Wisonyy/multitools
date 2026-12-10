import { useState } from 'react'
import { AlertCircle, Plus, RotateCcw, X } from 'lucide-react'
import Field from '../../../components/ui/Field.jsx'
import SelectField from '../../../components/ui/SelectField.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { formatNumber, parseNumber } from '../../../utils/numbers.js'
import { MODES, SCALES, computeAverage, passes } from './average.js'

const newRow = () => ({ id: crypto.randomUUID(), name: '', grade: '', weight: '' })
const startRows = () => [newRow(), newRow(), newRow()]

export default function GradeAverage() {
  const [mode, setMode] = useState('simple')
  const [scaleId, setScaleId] = useState('0-10')
  const [passText, setPassText] = useState('5')
  const [rows, setRows] = useState(startRows)

  const scale = SCALES.find((s) => s.id === scaleId)
  const pass = parseNumber(passText)
  const passValid = pass !== null && !Number.isNaN(pass) && pass >= scale.min && pass <= scale.max
  const result = computeAverage(rows, { mode, min: scale.min, max: scale.max, target: passValid ? pass : undefined })
  const modeInfo = MODES.find((m) => m.id === mode)

  const update = (id, patch) => setRows((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  const changeScale = (id) => {
    setScaleId(id)
    setPassText(String(SCALES.find((s) => s.id === id).pass))
  }

  const percentLeft = mode === 'percent' ? Math.max(0, 100 - result.weightUsed) : 0
  const final = mode === 'percent' && result.final !== undefined && result.final !== null ? result.final : null
  const shown = final ?? result.average
  const approved = shown !== null && passValid ? passes(shown, pass) : null

  return (
    <div>
      <div role="tablist" aria-label="Tipo de promedio" className="grid grid-cols-3 gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => setMode(m.id)}
            className={`rounded-xl px-3 py-2.5 text-sm font-medium transition ${mode === m.id ? 'bg-ink text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-slate-500">{modeInfo.help}</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <SelectField label="Escala de notas" options={SCALES.map((s) => ({ value: s.id, label: s.label }))} value={scaleId} onChange={(e) => changeScale(e.target.value)} />
        <Field
          label="Nota mínima para aprobar"
          inputMode="decimal"
          value={passText}
          onChange={(e) => setPassText(e.target.value)}
          error={passText && !passValid ? `Entre ${scale.min} y ${scale.max}.` : ''}
          hint="Cámbiala si en tu centro es distinta."
        />
      </div>

      <form className="mt-6" onSubmit={(e) => e.preventDefault()} noValidate>
        <div className="hidden gap-2 px-1 pb-1 text-xs font-medium text-slate-500 sm:grid sm:grid-cols-[1fr_120px_120px_40px]">
          <span>Asignatura o evaluación (opcional)</span>
          <span>Nota</span>
          <span>{mode === 'percent' ? 'Porcentaje' : mode === 'credits' ? 'Créditos' : ''}</span>
        </div>
        <ul className="space-y-2">
          {rows.map((row, i) => {
            const err = result.errors[i] ?? {}
            return (
              <li key={row.id} className="grid grid-cols-[1fr_1fr_auto] gap-2 rounded-xl bg-slate-50 p-2 sm:grid-cols-[1fr_120px_120px_40px] sm:bg-transparent sm:p-0">
                <input
                  aria-label={`Nombre ${i + 1}`}
                  placeholder={`Ej. ${mode === 'percent' ? ['Examen parcial', 'Trabajo', 'Examen final'][i % 3] : ['Matemáticas', 'Historia', 'Inglés'][i % 3]}`}
                  value={row.name}
                  onChange={(e) => update(row.id, { name: e.target.value })}
                  maxLength={60}
                  className="col-span-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm sm:col-span-1"
                />
                <div>
                  <input
                    aria-label={`Nota ${i + 1}`}
                    aria-invalid={Boolean(err.grade)}
                    inputMode="decimal"
                    placeholder="Nota"
                    value={row.grade}
                    onChange={(e) => update(row.id, { grade: e.target.value })}
                    className={`w-full rounded-xl border bg-white px-3 py-2.5 text-sm ${err.grade ? 'border-rose-400' : 'border-slate-200'}`}
                  />
                  {err.grade && <p className="mt-1 text-xs text-rose-600">{err.grade}</p>}
                </div>
                <div>
                  {mode !== 'simple' && (
                    <>
                      <div className="relative">
                        <input
                          aria-label={`${mode === 'percent' ? 'Porcentaje' : 'Créditos'} ${i + 1}`}
                          aria-invalid={Boolean(err.weight)}
                          inputMode="decimal"
                          placeholder={mode === 'percent' ? '%' : 'Créditos'}
                          value={row.weight}
                          onChange={(e) => update(row.id, { weight: e.target.value })}
                          className={`w-full rounded-xl border bg-white px-3 py-2.5 pr-7 text-sm ${err.weight ? 'border-rose-400' : 'border-slate-200'}`}
                        />
                        {mode === 'percent' && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-400">%</span>}
                      </div>
                      {err.weight && <p className="mt-1 text-xs text-rose-600">{err.weight}</p>}
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setRows((list) => (list.length > 1 ? list.filter((r) => r.id !== row.id) : [newRow()]))}
                  aria-label={`Quitar fila ${i + 1}`}
                  className="col-start-3 row-start-2 self-start rounded-lg p-2.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 sm:col-start-auto sm:row-start-auto"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setRows((list) => [...list, newRow()])} disabled={rows.length >= 40} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-40">
            <Plus className="h-4 w-4" aria-hidden="true" /> Añadir nota
          </button>
          <button type="button" onClick={() => setRows(startRows())} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Empezar de nuevo
          </button>
        </div>
      </form>

      <div className="mt-6" aria-live="polite">
        {result.error && (
          <p className="flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200" role="alert">
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" /> {result.error}
          </p>
        )}

        {!result.error && result.average !== null && (
          <div className="animate-fade-up rounded-2xl bg-violet-600 p-6 text-center text-white">
            <p className="text-sm text-violet-100">{final !== null ? 'Nota final' : mode === 'percent' ? `Promedio de lo evaluado (${formatNumber(result.weightUsed)} %)` : 'Tu promedio'}</p>
            <p className="mt-1 text-5xl font-extrabold tabular-nums">{formatNumber(shown)}</p>
            <p className="mt-1 text-sm text-violet-200">sobre {scale.max} · {result.count} nota{result.count === 1 ? '' : 's'}</p>
            {approved !== null && (final !== null || mode !== 'percent') && (
              <p className={`mt-3 inline-block rounded-full px-3 py-1 text-sm font-semibold ${approved ? 'bg-emerald-400/90 text-emerald-950' : 'bg-rose-300 text-rose-950'}`}>
                {approved ? 'Aprobado' : 'Por debajo del aprobado'}
              </p>
            )}
            {result.needed && (
              <p className="mx-auto mt-4 max-w-md rounded-xl bg-white/10 px-4 py-3 text-sm text-violet-50">
                Te falta un {formatNumber(percentLeft)} % por evaluar.{' '}
                {result.needed.status === 'done' && <>¡Ya tienes asegurado el aprobado ({formatNumber(pass)})!</>}
                {result.needed.status === 'impossible' && <>Aunque saques un {formatNumber(scale.max)}, no llegarías al {formatNumber(pass)}.</>}
                {result.needed.status === 'ok' && (
                  <>
                    Para llegar al {formatNumber(pass)} necesitas sacar al menos <strong className="text-white">{formatNumber(result.needed.value)}</strong> de media en lo que queda.
                  </>
                )}
              </p>
            )}
          </div>
        )}

        {!result.error && result.average === null && (
          <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
            Escribe tus notas{mode === 'percent' ? ' y su porcentaje' : mode === 'credits' ? ' y sus créditos' : ''} y el promedio aparecerá al instante.
          </p>
        )}
      </div>

      <ToolInfo
        sections={[
          {
            title: '¿Cómo se calcula el promedio?',
            content: (
              <>
                <p><strong>Simple:</strong> se suman las notas y se divide entre cuántas hay.</p>
                <p><strong>Ponderado:</strong> cada nota se multiplica por su peso (porcentaje o créditos), se suman y se divide entre la suma de los pesos. Ejemplo: un 8 en una asignatura de 6 créditos y un 6 en una de 4 dan (8·6 + 6·4) / 10 = 7,2.</p>
              </>
            ),
          },
          {
            title: '¿Qué nota necesito para aprobar?',
            content: (
              <p>
                En «Por porcentajes», escribe las notas que ya tienes con su peso. Si todavía no llegan al 100 %, te decimos qué
                nota media necesitas en lo que falta para alcanzar la nota mínima de aprobado.
              </p>
            ),
          },
          {
            title: 'Privacidad',
            content: <p>El cálculo se hace en tu navegador. Tus notas no se envían ni se guardan en ningún sitio.</p>,
          },
        ]}
      />
    </div>
  )
}
