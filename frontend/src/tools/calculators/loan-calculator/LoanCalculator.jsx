import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import Field from '../../../components/ui/Field.jsx'
import StatCard from '../../../components/ui/StatCard.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { formatMoney, formatNumber, parseNumber } from '../../../utils/numbers.js'
import { downloadTextFile, toCsv } from '../../../utils/download.js'
import { calculateLoan, summarizeByYear, validateLoan } from './loanUtils.js'

const segment = (active) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium transition ${active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`

export default function LoanCalculator() {
  const [amountText, setAmountText] = useState('')
  const [rateText, setRateText] = useState('')
  const [termText, setTermText] = useState('')
  const [termUnit, setTermUnit] = useState('years') // years | months
  const [view, setView] = useState('years') // vista de la tabla

  const { errors, loan, months } = useMemo(() => {
    const amount = parseNumber(amountText)
    const annualRate = parseNumber(rateText)
    const term = parseNumber(termText)
    const errors = {}
    if (Number.isNaN(amount)) errors.amount = 'Introduce un importe válido, por ejemplo 15000'
    if (Number.isNaN(annualRate)) errors.rate = 'Introduce un interés válido, por ejemplo 6,5'
    if (Number.isNaN(term)) errors.term = 'Introduce un plazo válido, por ejemplo 5'
    if (Object.keys(errors).length || amount === null || annualRate === null || term === null) {
      return { errors, loan: null }
    }
    const months = termUnit === 'years' ? Math.round(term * 12) : term
    const invalid = validateLoan({ amount, annualRate, months })
    if (Object.keys(invalid).length) return { errors: invalid, loan: null }
    return { errors, loan: calculateLoan(amount, annualRate, months), months }
  }, [amountText, rateText, termText, termUnit])

  const rows = useMemo(() => {
    if (!loan) return []
    return view === 'years'
      ? summarizeByYear(loan.schedule).map((y) => ({ ...y, label: `Año ${y.year}` }))
      : loan.schedule.map((m) => ({ ...m, label: `Mes ${m.month}` }))
  }, [loan, view])

  const downloadCsv = () => {
    const csv = toCsv(
      ['Mes', 'Cuota', 'Capital', 'Intereses', 'Capital pendiente'],
      loan.schedule.map((r) => [r.month, formatMoney(r.payment), formatMoney(r.principal), formatMoney(r.interest), formatMoney(r.balance)]),
    )
    downloadTextFile('tabla-amortizacion.csv', csv, 'text/csv')
  }

  const principalShare = loan ? Math.round((1000 * (loan.totalPaid - loan.totalInterest)) / loan.totalPaid) / 10 : 0

  return (
    <div>
      <form className="grid gap-4 sm:grid-cols-3" onSubmit={(e) => e.preventDefault()} noValidate>
        <Field
          label="Importe del préstamo"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={20}
          placeholder="Ej. 15000"
          value={amountText}
          onChange={(e) => setAmountText(e.target.value)}
          error={errors.amount}
        />
        <Field
          label="Interés anual (TIN)"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={8}
          placeholder="Ej. 6,5"
          suffix="%"
          value={rateText}
          onChange={(e) => setRateText(e.target.value)}
          error={errors.rate}
        />
        <div>
          <Field
            label={`Plazo (${termUnit === 'years' ? 'años' : 'meses'})`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            placeholder={termUnit === 'years' ? 'Ej. 5' : 'Ej. 60'}
            value={termText}
            onChange={(e) => setTermText(e.target.value)}
            error={errors.term}
          />
          <div className="mt-2 inline-flex rounded-xl bg-slate-100 p-1" role="radiogroup" aria-label="Unidad del plazo">
            {[['years', 'Años'], ['months', 'Meses']].map(([id, label]) => (
              <button key={id} type="button" role="radio" aria-checked={termUnit === id} onClick={() => setTermUnit(id)} className={segment(termUnit === id)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </form>

      <div className="mt-6" aria-live="polite">
        {loan ? (
          <div className="animate-fade-up">
            <div className="grid gap-3 sm:grid-cols-3">
              <StatCard value={formatMoney(loan.payment)} label="Cuota mensual" highlight />
              <StatCard value={formatMoney(loan.totalInterest)} label="Total de intereses" />
              <StatCard value={formatMoney(loan.totalPaid)} label="Total a pagar" />
            </div>

            {/* Proporción capital / intereses */}
            <div className="mt-5">
              <div className="flex h-3 overflow-hidden rounded-full bg-amber-400" aria-hidden="true">
                <div className="bg-brand-600" style={{ width: `${principalShare}%` }} />
              </div>
              <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-slate-600">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-brand-600" /> Capital: {formatNumber(principalShare)} %</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Intereses: {formatNumber(100 - principalShare)} %</span>
              </div>
              <p className="mt-2 text-sm text-slate-500">
                Pagarás {months} {months === 1 ? 'cuota' : 'cuotas'} mensuales. Por cada 100 pedidos devuelves {formatMoney((loan.totalPaid / (loan.totalPaid - loan.totalInterest)) * 100)}.
              </p>
            </div>

            {/* Tabla de amortización */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-slate-900">Tabla de amortización</h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl bg-slate-100 p-1" role="radiogroup" aria-label="Vista de la tabla">
                  {[['years', 'Por años'], ['months', 'Por meses']].map(([id, label]) => (
                    <button key={id} type="button" role="radio" aria-checked={view === id} onClick={() => setView(id)} className={segment(view === id)}>
                      {label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={downloadCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" aria-hidden="true" /> Descargar CSV
                </button>
              </div>
            </div>

            <div className="mt-3 max-h-96 overflow-auto rounded-xl ring-1 ring-slate-200">
              <table className="w-full min-w-[560px] text-right text-sm tabular-nums">
                <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 text-left font-medium">Periodo</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Pagado</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Capital</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Intereses</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Pendiente</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {rows.map((r) => (
                    <tr key={r.label}>
                      <th scope="row" className="px-4 py-2 text-left font-medium text-slate-700">{r.label}</th>
                      <td className="px-4 py-2">{formatMoney(r.payment)}</td>
                      <td className="px-4 py-2">{formatMoney(r.principal)}</td>
                      <td className="px-4 py-2 text-amber-700">{formatMoney(r.interest)}</td>
                      <td className="px-4 py-2 font-medium">{formatMoney(r.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          Object.keys(errors).length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
              Rellena el importe, el interés y el plazo para ver tu cuota mensual y la tabla de pagos.
            </p>
          )
        )}
      </div>

      <ToolInfo
        sections={[
          {
            title: '¿Cómo se calcula la cuota?',
            content: (
              <>
                <p>
                  Usamos el <strong>sistema francés</strong>, el más común en préstamos personales e hipotecas: pagas
                  siempre la misma cuota, pero al principio una mayor parte son intereses y, con el tiempo, cada vez más es
                  capital. Puedes verlo en la tabla de amortización.
                </p>
                <p className="font-mono text-sm">Cuota = P × i ÷ (1 − (1 + i)<sup>−n</sup>)</p>
                <p className="text-sm">P = importe, i = interés anual ÷ 12 ÷ 100, n = número de meses.</p>
              </>
            ),
          },
          {
            title: 'TIN, TAE y comisiones',
            content: (
              <p>
                Introduce el <strong>TIN</strong> (tipo de interés nominal). La TAE que anuncian los bancos incluye además
                comisiones y otros gastos, por lo que el coste real puede ser algo mayor. Este cálculo es orientativo: confirma
                siempre las condiciones con tu entidad.
              </p>
            ),
          },
          {
            title: 'Privacidad',
            content: <p>Todo se calcula en tu navegador. El CSV también se genera en tu dispositivo, sin enviar datos a ningún servidor.</p>,
          },
        ]}
      />
    </div>
  )
}
