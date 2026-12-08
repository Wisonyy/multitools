import { useMemo, useState } from 'react'
import { AlertCircle, RotateCcw } from 'lucide-react'
import Field from '../../../components/ui/Field.jsx'
import CopyButton from '../../../components/ui/CopyButton.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { formatNumber, parseNumber } from '../../../utils/numbers.js'
import { getMode, modes } from './percentUtils.js'

export default function PercentageCalculator() {
  const [modeId, setModeId] = useState(modes[0].id)
  // Guardamos lo escrito en cada modo por separado: al cambiar de pestaña no se pierde
  const [values, setValues] = useState({})
  const mode = getMode(modeId)
  const current = values[modeId] || {}

  const setField = (key, text) =>
    setValues((prev) => ({ ...prev, [modeId]: { ...prev[modeId], [key]: text } }))

  const { fieldErrors, result, error } = useMemo(() => {
    const fieldErrors = {}
    const numbers = {}
    let complete = true

    for (const field of mode.fields) {
      const n = parseNumber(current[field.key])
      if (n === null) complete = false
      else if (Number.isNaN(n)) {
        fieldErrors[field.key] = 'Introduce un número válido, por ejemplo 12,5'
        complete = false
      } else if (Math.abs(n) > 1e15) {
        fieldErrors[field.key] = 'El número es demasiado grande.'
        complete = false
      } else numbers[field.key] = n
    }

    if (!complete) return { fieldErrors, result: null, error: null }
    try {
      return { fieldErrors, result: mode.compute(numbers), error: null }
    } catch (e) {
      return { fieldErrors, result: null, error: e.message }
    }
  }, [mode, current])

  const resultText = result ? `${formatNumber(result.value)}${result.unit ? ' ' + result.unit : ''}` : ''

  return (
    <div>
      {/* Selector de tipo de cálculo */}
      <div role="tablist" aria-label="Tipo de cálculo" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={m.id === modeId}
            onClick={() => setModeId(m.id)}
            className={`rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              m.id === modeId ? 'bg-ink text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <h2 className="mt-6 text-lg font-semibold text-slate-900">{mode.question}</h2>

      <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()} noValidate>
        {mode.fields.map((field) => (
          <Field
            key={`${modeId}-${field.key}`}
            label={field.label}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            maxLength={24}
            placeholder={`Ej. ${field.placeholder}`}
            suffix={field.suffix}
            value={current[field.key] || ''}
            onChange={(e) => setField(field.key, e.target.value)}
            error={fieldErrors[field.key]}
          />
        ))}
      </form>

      <div className="mt-6" aria-live="polite">
        {error && (
          <p className="flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200" role="alert">
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" /> {error}
          </p>
        )}

        {result && (
          <div className="animate-fade-up rounded-2xl bg-brand-600 p-6 text-center text-white">
            <p className="text-sm text-brand-100">Resultado</p>
            <p className="mt-1 break-all text-4xl font-extrabold tabular-nums sm:text-5xl">{resultText}</p>
            <p className="mt-3 text-brand-50">{result.sentence}</p>
            <p className="mt-2 font-mono text-xs text-brand-200">{result.formula}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <CopyButton text={resultText} label="Copiar resultado" />
              <button
                type="button"
                onClick={() => setValues((prev) => ({ ...prev, [modeId]: {} }))}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" /> Limpiar
              </button>
            </div>
          </div>
        )}

        {!result && !error && (
          <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
            Rellena los dos campos y el resultado aparecerá al instante. Puedes usar coma o punto para los decimales.
          </p>
        )}
      </div>

      <ToolInfo
        sections={[
          {
            title: '¿Qué puedo calcular?',
            content: (
              <ul className="list-disc space-y-1 pl-5">
                <li><strong>% de un número:</strong> el 15 % de 200 es 30.</li>
                <li><strong>¿Qué % es?:</strong> 30 es el 15 % de 200.</li>
                <li><strong>Aumentar %:</strong> 200 más un 21 % de IVA son 242.</li>
                <li><strong>Descontar %:</strong> un producto de 80 con un 25 % de descuento cuesta 60.</li>
                <li><strong>Variación %:</strong> pasar de 50 a 65 es un aumento del 30 %.</li>
              </ul>
            ),
          },
          {
            title: '¿Cómo se calcula un porcentaje?',
            content: (
              <p>
                Un porcentaje es una fracción de 100. Para calcular el X % de una cantidad, divide X entre 100 y multiplica
                por la cantidad. Debajo de cada resultado te mostramos la fórmula usada, para que puedas comprobarla.
              </p>
            ),
          },
        ]}
      />
    </div>
  )
}
