import { useMemo, useState } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import Field from '../../../components/ui/Field.jsx'
import SelectField from '../../../components/ui/SelectField.jsx'
import CopyButton from '../../../components/ui/CopyButton.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { formatPrecise, parseNumber } from '../../../utils/numbers.js'
import { convert, getQuantity, getUnit, quantities, validateValue } from './units.js'

export default function UnitConverter() {
  const [quantityId, setQuantityId] = useState(quantities[0].id)
  const [valueText, setValueText] = useState('1')
  const [units, setUnits] = useState(() => Object.fromEntries(quantities.map((q) => [q.id, q.defaults])))

  const quantity = getQuantity(quantityId)
  const [fromId, toId] = units[quantityId]
  const from = getUnit(quantity, fromId)
  const to = getUnit(quantity, toId)

  const setPair = (pair) => setUnits((prev) => ({ ...prev, [quantityId]: pair }))
  const swap = () => setPair([toId, fromId])

  const { error, value, result } = useMemo(() => {
    const value = parseNumber(valueText)
    if (value === null) return { error: null, value: null, result: null }
    if (Number.isNaN(value)) return { error: 'Introduce un número válido, por ejemplo 2,5', value: null, result: null }
    const invalid = validateValue(value, quantity, from)
    if (invalid) return { error: invalid, value: null, result: null }
    return { error: null, value, result: convert(value, from, to) }
  }, [valueText, quantity, from, to])

  const options = quantity.units.map((u) => ({ value: u.id, label: `${u.name} (${u.symbol})` }))
  const resultText = result !== null ? `${formatPrecise(result)} ${to.symbol}` : ''

  return (
    <div>
      {/* Magnitudes */}
      <div role="tablist" aria-label="Tipo de magnitud" className="flex flex-wrap gap-2">
        {quantities.map((q) => (
          <button
            key={q.id}
            type="button"
            role="tab"
            aria-selected={q.id === quantityId}
            onClick={() => setQuantityId(q.id)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              q.id === quantityId ? 'bg-ink text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {q.name}
          </button>
        ))}
      </div>

      <form className="mt-6 grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto_1fr]" onSubmit={(e) => e.preventDefault()} noValidate>
        <Field
          label="Valor"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={24}
          value={valueText}
          onChange={(e) => setValueText(e.target.value)}
          error={error}
          className="self-start"
        />
        <SelectField label="De" options={options} value={fromId} onChange={(e) => setPair([e.target.value, toId])} className="self-start" />
        <button
          type="button"
          onClick={swap}
          className="grid h-12 w-12 place-items-center self-start justify-self-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-brand-600 sm:mt-7"
          aria-label="Intercambiar unidades"
          title="Intercambiar unidades"
        >
          <ArrowLeftRight className="h-5 w-5 rotate-90 sm:rotate-0" aria-hidden="true" />
        </button>
        <SelectField label="A" options={options} value={toId} onChange={(e) => setPair([fromId, e.target.value])} className="self-start" />
      </form>

      <div className="mt-6" aria-live="polite">
        {result !== null ? (
          <div className="animate-fade-up rounded-2xl bg-brand-600 p-6 text-center text-white">
            <p className="text-brand-100">{formatPrecise(value)} {from.symbol} =</p>
            <p className="mt-1 break-all text-4xl font-extrabold tabular-nums sm:text-5xl">{resultText}</p>
            <p className="mt-2 text-sm text-brand-100">{to.name}</p>
            <div className="mt-4"><CopyButton text={resultText} label="Copiar resultado" /></div>
          </div>
        ) : (
          !error && (
            <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
              Escribe un valor para convertirlo.
            </p>
          )
        )}
      </div>

      {/* Equivalencias en todas las unidades */}
      {value !== null && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">
            {formatPrecise(value)} {from.symbol} en todas las unidades de {quantity.name.toLowerCase()}
          </h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {quantity.units.filter((u) => u.id !== from.id).map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => setPair([fromId, u.id])}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left text-sm ring-1 transition ${
                    u.id === toId ? 'bg-brand-50 ring-brand-200' : 'bg-white ring-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-slate-500">{u.name}</span>
                  <span className="font-semibold tabular-nums text-slate-900">{formatPrecise(convert(value, from, u))} {u.symbol}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ToolInfo
        sections={[
          {
            title: '¿Qué puedo convertir?',
            content: (
              <p>
                Longitud, peso, temperatura, volumen, área, velocidad, tiempo y datos digitales, en unidades del sistema
                métrico y anglosajón. Pulsa cualquier fila de la lista de equivalencias para elegirla como destino.
              </p>
            ),
          },
          {
            title: 'Datos: ¿KB o KiB?',
            content: (
              <p>
                1 KB (kilobyte) son 1000 bytes, mientras que 1 KiB (kibibyte) son 1024 bytes. Muchos sistemas operativos
                muestran KiB con el nombre «KB»; por eso un disco de 1 TB aparece como unos 931 GB.
              </p>
            ),
          },
          {
            title: 'Precisión',
            content: (
              <p>
                Usamos los factores de conversión oficiales (por ejemplo, 1 pulgada = 2,54 cm exactos) y mostramos hasta 10
                cifras significativas. Las unidades de volumen de cocina son las de Estados Unidos.
              </p>
            ),
          },
        ]}
      />
    </div>
  )
}
