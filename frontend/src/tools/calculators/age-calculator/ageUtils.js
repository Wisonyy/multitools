/**
 * Lógica de la calculadora de edad (sin React, fácil de probar).
 * Todas las fechas se manejan en UTC para evitar errores por
 * cambios de horario de verano.
 */
const MS_PER_DAY = 24 * 60 * 60 * 1000
export const MIN_DATE = '1900-01-01'

/** "2000-05-17" -> Date UTC. Devuelve null si el texto no es una fecha válida. */
export function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return null
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  // Rechaza fechas imposibles como 2023-02-30
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null
  return date
}

/** Date -> "2000-05-17" */
export function toInputValue(date) {
  return date.toISOString().slice(0, 10)
}

/** Hoy (según el reloj del usuario) como "YYYY-MM-DD". */
export function todayValue() {
  const now = new Date()
  return toInputValue(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())))
}

const daysInMonth = (year, month) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate()

/**
 * Suma meses a una fecha. Si el día no existe en el mes destino,
 * usa el último día del mes (31 ene + 1 mes = 28/29 feb).
 */
function addMonths(date, months) {
  const total = date.getUTCMonth() + months
  const year = date.getUTCFullYear() + Math.floor(total / 12)
  const month = ((total % 12) + 12) % 12
  const day = Math.min(date.getUTCDate(), daysInMonth(year, month))
  return new Date(Date.UTC(year, month, day))
}

const diffDays = (a, b) => Math.round((b - a) / MS_PER_DAY)

/** Valida las dos fechas. Devuelve un mensaje de error o null. */
export function validateDates(birthValue, refValue) {
  if (!birthValue) return 'Introduce tu fecha de nacimiento.'
  const birth = parseDate(birthValue)
  if (!birth) return 'La fecha de nacimiento no es válida.'
  if (birth < parseDate(MIN_DATE)) return 'La fecha de nacimiento debe ser posterior a 1900.'
  const ref = parseDate(refValue)
  if (!ref) return 'La fecha de referencia no es válida.'
  if (birth > ref) return 'La fecha de nacimiento no puede ser posterior a la fecha de referencia.'
  return null
}

/**
 * Calcula la edad entre dos fechas (Date UTC, birth <= ref).
 * Devuelve años, meses y días exactos, totales y próximo cumpleaños.
 */
export function calculateAge(birth, ref) {
  // Meses completos transcurridos
  let totalMonths =
    (ref.getUTCFullYear() - birth.getUTCFullYear()) * 12 + (ref.getUTCMonth() - birth.getUTCMonth())
  if (addMonths(birth, totalMonths) > ref) totalMonths -= 1

  const years = Math.floor(totalMonths / 12)
  const months = totalMonths % 12
  const days = diffDays(addMonths(birth, totalMonths), ref)
  const totalDays = diffDays(birth, ref)

  // Próximo cumpleaños (los nacidos el 29 feb lo celebran el 28 feb en años no bisiestos)
  let next = addMonths(birth, (years + 1) * 12)
  const thisYears = addMonths(birth, years * 12)
  const isBirthdayToday = months === 0 && days === 0 && totalDays > 0
  if (isBirthdayToday) next = thisYears

  return {
    years,
    months,
    days,
    totalMonths,
    totalWeeks: Math.floor(totalDays / 7),
    totalDays,
    isBirthdayToday,
    nextBirthday: next,
    daysToNextBirthday: diffDays(ref, next),
    nextAge: isBirthdayToday ? years : years + 1,
  }
}
