import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, ArrowLeftRight, RefreshCw } from 'lucide-react'
import Field from '../../../components/ui/Field.jsx'
import SelectField from '../../../components/ui/SelectField.jsx'
import CopyButton from '../../../components/ui/CopyButton.jsx'
import Spinner from '../../../components/Spinner.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { parseNumber } from '../../../utils/numbers.js'
import { convertCurrency, getExchangeRates } from '../../../services/exchangeRates.js'

// Nombres de monedas en español generados por el navegador ("USD" -> "dólar estadounidense")
const currencyNames = new Intl.DisplayNames('es', { type: 'currency' })
const nameOf = (code) => {
  const n = currencyNames.of(code)
  return n ? n.charAt(0).toUpperCase() + n.slice(1) : code
}
const formatCurrency = (value, code) =>
  new Intl.NumberFormat('es', { style: 'currency', currency: code, useGrouping: 'always' }).format(value)
const formatRate = (value) => new Intl.NumberFormat('es', { maximumSignificantDigits: 6 }).format(value)
const longDate = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

// Monedas que mostramos primero en la tabla rápida
const FEATURED = ['USD', 'EUR', 'MXN', 'BRL', 'GBP', 'CAD', 'JPY', 'CNY', 'CHF']

export default function CurrencyConverter() {
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [data, setData] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [amountText, setAmountText] = useState('100')
  const [from, setFrom] = useState('USD')
  const [to, setTo] = useState('EUR')

  const load = useCallback(async (force = false) => {
    setStatus('loading')
    try {
      setData(await getExchangeRates({ force }))
      setStatus('ready')
    } catch (e) {
      setLoadError(e.message)
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const options = useMemo(() => {
    if (!data) return []
    return Object.keys(data.rates)
      .map((code) => ({ value: code, label: `${code} · ${nameOf(code)}` }))
      .sort((a, b) => a.value.localeCompare(b.value))
  }, [data])

  const { amount, error, result } = useMemo(() => {
    const amount = parseNumber(amountText)
    if (amount === null || !data) return { amount: null, error: null, result: null }
    if (Number.isNaN(amount)) return { amount: null, error: 'Introduce un importe válido, por ejemplo 250,50', result: null }
    if (amount < 0) return { amount: null, error: 'El importe no puede ser negativo.', result: null }
    if (amount > 1e13) return { amount: null, error: 'El importe es demasiado grande.', result: null }
    return { amount, error: null, result: convertCurrency(amount, from, to, data.rates) }
  }, [amountText, from, to, data])

  if (status === 'loading' && !data) return <Spinner label="Obteniendo tipos de cambio…" />

  if (status === 'error') {
    return (
      <div className="py-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" aria-hidden="true" />
        <p className="mt-3 font-medium text-slate-800">{loadError}</p>
        <button type="button" onClick={() => load(true)} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
          <RefreshCw className="h-4 w-4" aria-hidden="true" /> Reintentar
        </button>
      </div>
    )
  }

  const unitRate = convertCurrency(1, from, to, data.rates)
  const resultText = result !== null ? formatCurrency(result, to) : ''
  const featured = FEATURED.filter((c) => c !== from && data.rates[c])

  return (
    <div>
      <form className="grid gap-4 sm:grid-cols-[1fr_1fr_auto_1fr]" onSubmit={(e) => e.preventDefault()} noValidate>
        <Field
          label="Importe"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={20}
          value={amountText}
          onChange={(e) => setAmountText(e.target.value)}
          error={error}
          suffix={from}
          className="self-start [&_input]:pr-14"
        />
        <SelectField label="De" options={options} value={from} onChange={(e) => setFrom(e.target.value)} className="self-start" />
        <button
          type="button"
          onClick={() => { setFrom(to); setTo(from) }}
          className="grid h-12 w-12 place-items-center self-start justify-self-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-brand-600 sm:mt-7"
          aria-label="Intercambiar monedas"
          title="Intercambiar monedas"
        >
          <ArrowLeftRight className="h-5 w-5 rotate-90 sm:rotate-0" aria-hidden="true" />
        </button>
        <SelectField label="A" options={options} value={to} onChange={(e) => setTo(e.target.value)} className="self-start" />
      </form>

      <div className="mt-6" aria-live="polite">
        {result !== null ? (
          <div className="animate-fade-up rounded-2xl bg-brand-600 p-6 text-center text-white">
            <p className="text-brand-100">{formatCurrency(amount, from)} =</p>
            <p className="mt-1 break-all text-4xl font-extrabold tabular-nums sm:text-5xl">{resultText}</p>
            <p className="mt-3 text-sm text-brand-100">
              1 {from} = {formatRate(unitRate)} {to} · 1 {to} = {formatRate(1 / unitRate)} {from}
            </p>
            <div className="mt-4"><CopyButton text={resultText} label="Copiar resultado" /></div>
          </div>
        ) : (
          !error && (
            <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
              Escribe un importe para convertirlo.
            </p>
          )
        )}
      </div>

      {/* Fecha y fuente de los datos */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs text-slate-500">
        <span>
          Tipos de referencia del Banco Central Europeo del {longDate.format(new Date(`${data.date}T00:00:00Z`))}.
        </span>
        <button type="button" onClick={() => load(true)} disabled={status === 'loading'} className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline disabled:opacity-50">
          <RefreshCw className={`h-3 w-3 ${status === 'loading' ? 'animate-spin' : ''}`} aria-hidden="true" /> Actualizar
        </button>
      </div>
      {data.stale && (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-center text-xs text-amber-800 ring-1 ring-amber-200" role="status">
          No pudimos conectar con el servicio: mostramos los últimos tipos guardados en tu dispositivo.
        </p>
      )}

      {/* Tabla rápida */}
      {amount !== null && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">{formatCurrency(amount, from)} en otras monedas</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {featured.map((code) => (
              <li key={code}>
                <button
                  type="button"
                  onClick={() => setTo(code)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left text-sm ring-1 transition ${
                    code === to ? 'bg-brand-50 ring-brand-200' : 'bg-white ring-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-slate-500">{nameOf(code)}</span>
                  <span className="font-semibold tabular-nums text-slate-900">{formatCurrency(convertCurrency(amount, from, code, data.rates), code)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ToolInfo
        sections={[
          {
            title: '¿De dónde salen los tipos de cambio?',
            content: (
              <p>
                Usamos los tipos de referencia que publica el Banco Central Europeo cada día laborable, a través del servicio
                gratuito Frankfurter. Son tipos oficiales de referencia: los bancos y casas de cambio aplican sus propios
                márgenes y comisiones, por lo que el importe que recibas puede ser algo distinto.
              </p>
            ),
          },
          {
            title: 'Monedas disponibles',
            content: (
              <p>
                Incluye las {options.length} monedas que publica el BCE: dólar, euro, peso mexicano, real brasileño, libra,
                yen y otras. Por ahora no están disponibles monedas como el peso colombiano, argentino o chileno.
              </p>
            ),
          },
        ]}
      />
    </div>
  )
}
