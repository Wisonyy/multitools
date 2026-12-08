import { useMemo, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import Field from '../../../components/ui/Field.jsx'
import CopyButton from '../../../components/ui/CopyButton.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { formatMoney, formatNumber, parseNumber } from '../../../utils/numbers.js'
import { calculateTax, presetRates, validateTax } from './taxUtils.js'

const modeOptions = [
  { id: 'add', label: 'Añadir impuesto', hint: 'Tengo el precio sin impuesto' },
  { id: 'remove', label: 'Quitar impuesto', hint: 'Tengo el precio con impuesto incluido' },
]

export default function TaxCalculator() {
  const [mode, setMode] = useState('add')
  const [amountText, setAmountText] = useState('')
  const [rateText, setRateText] = useState('21')

  const { errors, result, rate } = useMemo(() => {
    const errors = {}
    const amount = parseNumber(amountText)
    const rate = parseNumber(rateText)
    if (Number.isNaN(amount)) errors.amount = 'Introduce un importe válido, por ejemplo 99,90'
    if (Number.isNaN(rate)) errors.rate = 'Introduce una tasa válida, por ejemplo 21'
    if (rate === null) errors.rate = 'Indica la tasa del impuesto.'
    if (Object.keys(errors).length || amount === null) return { errors, result: null, rate }

    const invalid = validateTax(amount, rate)
    if (invalid) return { errors: { [invalid.field]: invalid.message }, result: null, rate }
    return { errors, result: calculateTax(amount, rate, mode), rate }
  }, [amountText, rateText, mode])

  const summary = result
    ? `Base: ${formatMoney(result.base)} | Impuesto (${formatNumber(rate)} %): ${formatMoney(result.tax)} | Total: ${formatMoney(result.total)}`
    : ''

  return (
    <div>
      {/* Modo: añadir o quitar */}
      <div role="radiogroup" aria-label="Tipo de cálculo" className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5">
        {modeOptions.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={mode === m.id}
            onClick={() => setMode(m.id)}
            className={`rounded-xl px-3 py-2.5 text-left transition sm:text-center ${
              mode === m.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="block text-sm font-semibold">{m.label}</span>
            <span className="block text-xs text-slate-500">{m.hint}</span>
          </button>
        ))}
      </div>

      <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()} noValidate>
        <Field
          label={mode === 'add' ? 'Precio sin impuesto' : 'Precio con impuesto incluido'}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={24}
          placeholder="Ej. 100"
          value={amountText}
          onChange={(e) => setAmountText(e.target.value)}
          error={errors.amount}
        />
        <Field
          label="Tasa del impuesto"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={8}
          suffix="%"
          value={rateText}
          onChange={(e) => setRateText(e.target.value)}
          error={errors.rate}
        />
      </form>

      {/* Tasas rápidas por país */}
      <div className="mt-3">
        <p className="mb-2 text-xs font-medium text-slate-500">Tasas generales habituales:</p>
        <div className="flex flex-wrap gap-2">
          {presetRates.map((p) => {
            const active = parseNumber(rateText) === p.rate
            return (
              <button
                key={p.country}
                type="button"
                onClick={() => setRateText(String(p.rate))}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  active ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
                aria-pressed={active}
              >
                {p.country} · {p.tax} {p.rate} %
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-6" aria-live="polite">
        {result ? (
          <div className="animate-fade-up overflow-hidden rounded-2xl ring-1 ring-slate-200">
            <dl className="divide-y divide-slate-100 bg-white text-sm">
              <div className="flex justify-between px-5 py-3">
                <dt className="text-slate-500">Base imponible (sin impuesto)</dt>
                <dd className="font-semibold tabular-nums">{formatMoney(result.base)}</dd>
              </div>
              <div className="flex justify-between px-5 py-3">
                <dt className="text-slate-500">Impuesto ({formatNumber(rate)} %)</dt>
                <dd className="font-semibold tabular-nums">{mode === 'add' ? '+ ' : ''}{formatMoney(result.tax)}</dd>
              </div>
            </dl>
            <div className="flex items-center justify-between bg-brand-600 px-5 py-4 text-white">
              <span className="font-medium">Total con impuesto</span>
              <span className="text-2xl font-extrabold tabular-nums">{formatMoney(result.total)}</span>
            </div>
            <div className="flex flex-wrap justify-center gap-2 bg-slate-50 px-5 py-3">
              <CopyButton text={summary} label="Copiar desglose" />
              <button
                type="button"
                onClick={() => setAmountText('')}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-200"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" /> Limpiar
              </button>
            </div>
          </div>
        ) : (
          !errors.amount && !errors.rate && (
            <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
              Escribe un importe y verás al instante la base, el impuesto y el total.
            </p>
          )
        )}
      </div>

      <ToolInfo
        sections={[
          {
            title: '¿Añadir o quitar el impuesto?',
            content: (
              <>
                <p><strong>Añadir impuesto:</strong> si tienes el precio neto. 100 + 21 % = 121.</p>
                <p>
                  <strong>Quitar impuesto:</strong> si el precio ya incluye el impuesto y quieres saber la base.
                  Ojo: no se resta el 21 % sin más; se divide entre 1,21. Así, 121 ÷ 1,21 = 100.
                </p>
              </>
            ),
          },
          {
            title: 'Sobre las tasas de cada país',
            content: (
              <p>
                Las tasas rápidas son las generales de cada país y pueden cambiar. Muchos países tienen además tasas
                reducidas o exenciones para ciertos productos: en ese caso escribe la tasa que corresponda. Este cálculo es
                orientativo y no sustituye el asesoramiento de un profesional.
              </p>
            ),
          },
        ]}
      />
    </div>
  )
}
