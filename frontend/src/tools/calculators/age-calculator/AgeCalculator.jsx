import { useMemo, useState } from 'react'
import { Cake, RotateCcw } from 'lucide-react'
import Field from '../../../components/ui/Field.jsx'
import StatCard from '../../../components/ui/StatCard.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { MIN_DATE, calculateAge, parseDate, todayValue, validateDates } from './ageUtils.js'

const number = new Intl.NumberFormat('es')
const longDate = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const plural = (n, one, many) => `${number.format(n)} ${n === 1 ? one : many}`

export default function AgeCalculator() {
  const [birth, setBirth] = useState('')
  const [reference, setReference] = useState(todayValue)
  const [touched, setTouched] = useState(false)

  // Se recalcula automáticamente al cambiar cualquiera de las fechas
  const { error, result } = useMemo(() => {
    const err = validateDates(birth, reference)
    if (err) return { error: err, result: null }
    return { error: null, result: calculateAge(parseDate(birth), parseDate(reference)) }
  }, [birth, reference])

  // No mostramos "Introduce tu fecha" antes de que el usuario haga nada
  const visibleError = touched || birth ? error : null
  const isToday = reference === todayValue()

  const reset = () => {
    setBirth('')
    setReference(todayValue())
    setTouched(false)
  }

  return (
    <div>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()} noValidate>
        <Field
          label="Fecha de nacimiento"
          type="date"
          value={birth}
          min={MIN_DATE}
          max={reference || undefined}
          onChange={(e) => setBirth(e.target.value)}
          onBlur={() => setTouched(true)}
          error={visibleError}
          required
        />
        <Field
          label="Calcular la edad a fecha de"
          type="date"
          value={reference}
          min={MIN_DATE}
          onChange={(e) => setReference(e.target.value)}
          hint={isToday ? 'Por defecto, hoy. Cámbiala para saber tu edad en otra fecha.' : 'Fecha personalizada.'}
        />
      </form>

      {result ? (
        <div className="mt-8 animate-fade-up" aria-live="polite">
          {result.isBirthdayToday && (
            <p className="mb-4 flex items-center justify-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-center font-medium text-amber-800 ring-1 ring-amber-200">
              <Cake className="h-5 w-5" aria-hidden="true" /> ¡Feliz cumpleaños! Cumples {result.years} años.
            </p>
          )}

          <p className="text-center text-sm font-medium text-slate-500">Tu edad es</p>
          <div className="mt-3 grid grid-cols-3 gap-3">
            <StatCard value={result.years} label={result.years === 1 ? 'año' : 'años'} highlight />
            <StatCard value={result.months} label={result.months === 1 ? 'mes' : 'meses'} />
            <StatCard value={result.days} label={result.days === 1 ? 'día' : 'días'} />
          </div>

          <dl className="mt-6 grid gap-x-6 gap-y-3 rounded-xl bg-slate-50 p-5 text-sm ring-1 ring-slate-200 sm:grid-cols-2">
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Total en meses</dt><dd className="font-semibold tabular-nums">{plural(result.totalMonths, 'mes', 'meses')}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Total en semanas</dt><dd className="font-semibold tabular-nums">{plural(result.totalWeeks, 'semana', 'semanas')}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Total en días</dt><dd className="font-semibold tabular-nums">{plural(result.totalDays, 'día', 'días')}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Naciste un</dt><dd className="font-semibold capitalize">{longDate.format(parseDate(birth)).split(',')[0]}</dd></div>
            <div className="flex justify-between gap-4 sm:col-span-2">
              <dt className="text-slate-500">Próximo cumpleaños</dt>
              <dd className="text-right font-semibold">
                {result.daysToNextBirthday === 0
                  ? 'Hoy'
                  : `${longDate.format(result.nextBirthday)} · faltan ${plural(result.daysToNextBirthday, 'día', 'días')} (${result.nextAge} años)`}
              </dd>
            </div>
          </dl>

          <div className="mt-5 text-center">
            <button type="button" onClick={reset} className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Empezar de nuevo
            </button>
          </div>
        </div>
      ) : (
        !visibleError && (
          <p className="mt-8 rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
            Elige tu fecha de nacimiento y verás tu edad al instante.
          </p>
        )
      )}

      <ToolInfo
        sections={[
          {
            title: '¿Cómo se calcula la edad?',
            content: (
              <p>
                Contamos los años y meses completos desde tu fecha de nacimiento y, después, los días restantes.
                Por ejemplo, alguien nacido el 17 de mayo de 2000 tiene, el 7 de diciembre de 2026, 26 años, 6 meses y 20 días.
              </p>
            ),
          },
          {
            title: '¿Y si nací el 29 de febrero?',
            content: (
              <p>
                En los años que no son bisiestos consideramos que cumples años el 28 de febrero, que es el criterio más habitual.
              </p>
            ),
          },
          {
            title: 'Privacidad',
            content: <p>El cálculo se hace en tu navegador. Tu fecha de nacimiento no se envía ni se guarda en ningún servidor.</p>,
          },
        ]}
      />
    </div>
  )
}
