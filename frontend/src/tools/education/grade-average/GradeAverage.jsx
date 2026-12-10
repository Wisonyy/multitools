import { useState } from 'react'
import { AlertCircle, Plus, RotateCcw, X } from 'lucide-react'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import Field from '../../../components/ui/Field.jsx'
import SelectField from '../../../components/ui/SelectField.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { formatNumber, parseNumber } from '../../../utils/numbers.js'
import { MODES, SCALES, computeAverage, computeCumulative, computeUnits, effectiveTarget, passes, roundHalfUp } from './average.js'
import UnitsEditor, { startUnits } from './UnitsEditor.jsx'

const newRow = () => ({ id: crypto.randomUUID(), name: '', grade: '', weight: '' })
const startRows = () => [newRow(), newRow(), newRow()]
const DEFAULT_SCALE = '0-20' // escala vigesimal, la de colegios y universidades del Perú

const PLACEHOLDERS = {
  simple: ['Práctica 1', 'Práctica 2', 'Práctica 3'],
  percent: ['Examen parcial', 'Prácticas', 'Examen final'],
  credits: ['Cálculo I', 'Física I', 'Redacción'],
}

export default function GradeAverage() {
  const [mode, setMode] = useState('simple')
  const [scaleId, setScaleId] = useState(DEFAULT_SCALE)
  const [passText, setPassText] = useState(String(SCALES.find((s) => s.id === DEFAULT_SCALE).pass))
  const [rounding, setRounding] = useState(false)
  const [rows, setRows] = useState(startRows)
  const [units, setUnits] = useState(startUnits)
  const [previous, setPrevious] = useState({ average: '', credits: '' })

  const scale = SCALES.find((s) => s.id === scaleId)
  const pass = parseNumber(passText)
  const passValid = pass !== null && !Number.isNaN(pass) && pass >= scale.min && pass <= scale.max
  const target = passValid ? effectiveTarget(pass, rounding) : undefined
  const opts = { min: scale.min, max: scale.max, target }

  const isUnits = mode === 'units'
  const result = isUnits ? computeUnits(units, opts) : computeAverage(rows, { ...opts, mode })
  const cumulative = mode === 'credits' ? computeCumulative(previous, result, opts) : { value: null }
  const modeInfo = MODES.find((m) => m.id === mode)

  const update = (id, patch) => setRows((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  const changeScale = (id) => {
    setScaleId(id)
    setPassText(String(SCALES.find((s) => s.id === id).pass))
  }
  const reset = () => {
    setRows(startRows())
    setUnits(startUnits())
    setPrevious({ average: '', credits: '' })
  }

  // Nota final del curso (simple, o porcentajes/unidades con el 100 % calificado). El ponderado del ciclo no se redondea.
  const courseMode = mode !== 'credits'
  const final = mode === 'simple' ? result.average : (result.final ?? null)
  const finalShown = final !== null && courseMode && rounding ? roundHalfUp(final) : final
  const shown = finalShown ?? result.average
  const approved = finalShown !== null && passValid ? passes(finalShown, pass) : null
  const evaluated = isUnits ? result.evaluated : result.weightUsed

  let caption = 'Tu promedio'
  if (mode === 'credits') caption = 'Promedio ponderado del ciclo'
  else if (final !== null) caption = 'Nota final del curso'
  else caption = `Promedio de lo calificado (${formatNumber(evaluated)} % de la nota)`

  return (
    <div>
      <div role="tablist" aria-label="Tipo de promedio" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
          hint="Revísala en el reglamento de tu universidad."
        />
      </div>
      {courseMode && (
        <Checkbox className="mt-4" checked={rounding} onChange={setRounding}>
          Redondear la nota final a entero (0,5 sube: 10,5 → 11)
        </Checkbox>
      )}

      <form className="mt-6" onSubmit={(e) => e.preventDefault()} noValidate>
        {isUnits ? (
          <UnitsEditor units={units} setUnits={setUnits} result={result} />
        ) : (
          <>
            <div className="hidden gap-2 px-1 pb-1 text-xs font-medium text-slate-500 sm:grid sm:grid-cols-[1fr_120px_120px_40px]">
              <span>{mode === 'credits' ? 'Curso' : 'Evaluación'} (opcional)</span>
              <span>{mode === 'credits' ? 'Nota final' : 'Nota'}</span>
              <span>{mode === 'percent' ? 'Porcentaje' : mode === 'credits' ? 'Créditos' : ''}</span>
            </div>
            <ul className="space-y-2">
              {rows.map((row, i) => {
                const err = result.errors[i] ?? {}
                return (
                  <li key={row.id} className="grid grid-cols-[1fr_1fr_auto] gap-2 rounded-xl bg-slate-50 p-2 sm:grid-cols-[1fr_120px_120px_40px] sm:bg-transparent sm:p-0">
                    <input
                      aria-label={`Nombre ${i + 1}`}
                      placeholder={`Ej. ${PLACEHOLDERS[mode][i % 3]}`}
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
          </>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          {!isUnits && (
            <button type="button" onClick={() => setRows((list) => [...list, newRow()])} disabled={rows.length >= 40} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-40">
              <Plus className="h-4 w-4" aria-hidden="true" /> {mode === 'credits' ? 'Añadir curso' : 'Añadir nota'}
            </button>
          )}
          <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Empezar de nuevo
          </button>
        </div>

        {mode === 'credits' && (
          <fieldset className="mt-6 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
            <legend className="px-1 text-sm font-semibold text-slate-700">Ciclos anteriores (opcional)</legend>
            <p className="text-xs text-slate-500">Para tu promedio ponderado acumulado. Lo encuentras en tu récord académico o historial de notas.</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Field label="Promedio ponderado acumulado" inputMode="decimal" placeholder="Ej. 13,45" value={previous.average} onChange={(e) => setPrevious((p) => ({ ...p, average: e.target.value }))} error={cumulative.errors?.average} />
              <Field label="Créditos acumulados" inputMode="decimal" placeholder="Ej. 88" value={previous.credits} onChange={(e) => setPrevious((p) => ({ ...p, credits: e.target.value }))} error={cumulative.errors?.credits} />
            </div>
          </fieldset>
        )}
      </form>

      <div className="mt-6" aria-live="polite">
        {result.error && (
          <p className="flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200" role="alert">
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" /> {result.error}
          </p>
        )}

        {!result.error && result.average !== null && (
          <div className="animate-fade-up rounded-2xl bg-violet-600 p-6 text-center text-white">
            <p className="text-sm text-violet-100">{caption}</p>
            <p className="mt-1 text-5xl font-extrabold tabular-nums">{formatNumber(shown)}</p>
            <p className="mt-1 text-sm text-violet-200">
              sobre {scale.max}
              {finalShown !== null && finalShown !== final && ` · sin redondear: ${formatNumber(final)}`}
              {mode === 'credits' && ` · ${formatNumber(result.weightUsed)} créditos`}
            </p>
            {approved !== null && (
              <p className={`mt-3 inline-block rounded-full px-3 py-1 text-sm font-semibold ${approved ? 'bg-emerald-400/90 text-emerald-950' : 'bg-rose-300 text-rose-950'}`}>
                {approved ? 'Aprobado' : 'Desaprobado'}
              </p>
            )}
            {result.needed && (
              <p className="mx-auto mt-4 max-w-md rounded-xl bg-white/10 px-4 py-3 text-sm text-violet-50">
                Te falta calificar el {formatNumber(result.needed.remaining)} % de la nota.{' '}
                {result.needed.status === 'done' && <>¡Ya tienes asegurado el {formatNumber(pass)}!</>}
                {result.needed.status === 'impossible' && <>Aunque saques {formatNumber(scale.max)} en todo, no llegarías al {formatNumber(pass)}.</>}
                {result.needed.status === 'ok' && (
                  <>
                    Para aprobar con {formatNumber(pass)} necesitas al menos <strong className="text-white">{formatNumber(result.needed.value)}</strong> de media en lo que falta
                    {rounding && ' (contando con que 10,5 redondea a 11)'}.
                  </>
                )}
              </p>
            )}
            {cumulative.value !== null && (
              <p className="mx-auto mt-4 max-w-md rounded-xl bg-white/10 px-4 py-3 text-sm text-violet-50">
                Promedio ponderado acumulado: <strong className="text-lg text-white">{formatNumber(cumulative.value)}</strong> con {formatNumber(cumulative.credits)} créditos.
              </p>
            )}
            {result.warning && <p className="mt-3 text-xs text-violet-100">{result.warning}</p>}
          </div>
        )}

        {!result.error && result.average === null && (
          <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
            {isUnits
              ? 'Pon el % de cada unidad y de sus evaluaciones (están en tu sílabo) y escribe las notas que ya tienes.'
              : `Escribe tus notas${mode === 'percent' ? ' y su porcentaje' : mode === 'credits' ? ' y los créditos de cada curso' : ''} y el promedio aparecerá al instante.`}
          </p>
        )}
      </div>

      <ToolInfo
        sections={[
          {
            title: '¿Cómo se calcula?',
            content: (
              <>
                <p><strong>Simple:</strong> se suman las notas y se divide entre cuántas hay.</p>
                <p><strong>Por porcentajes:</strong> cada nota se multiplica por su %, por ejemplo examen parcial 30 %, prácticas 30 % y examen final 40 %.</p>
                <p><strong>Por unidades:</strong> el promedio de cada unidad se calcula con sus evaluaciones y luego cada unidad aporta su % a la nota final. Ejemplo: Unidad I (30 %) = examen 50 % + evaluación continua 50 %.</p>
                <p><strong>Ponderado del ciclo:</strong> cada nota final se multiplica por los créditos del curso y se divide entre el total de créditos. Ejemplo: 14 en un curso de 4 créditos y 12 en uno de 3 dan (14·4 + 12·3) / 7 = 13,14.</p>
              </>
            ),
          },
          {
            title: '¿Dónde encuentro los porcentajes?',
            content: (
              <p>
                En el sílabo de cada curso, en el apartado de evaluación. Cada universidad, facultad e incluso cada curso puede
                tener una fórmula distinta, por eso aquí los escribes tú. La nota mínima y si se redondea el 0,5 dependen del
                reglamento de tu universidad: si tienes dudas, consúltalo en tu facultad.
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
