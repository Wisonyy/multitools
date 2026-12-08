/**
 * Utilidades numéricas compartidas por las calculadoras.
 */

/**
 * Convierte lo que escribe el usuario en número.
 * Acepta coma o punto decimal: "12,5" -> 12.5, "1.234,5" -> 1234.5, "1,234.5" -> 1234.5
 * Devuelve null si está vacío y NaN si no es un número válido.
 */
export function parseNumber(input) {
  let s = String(input ?? '').trim().replace(/\s/g, '')
  if (s === '') return null

  const lastComma = s.lastIndexOf(',')
  const lastDot = s.lastIndexOf('.')
  if (lastComma > -1 && lastDot > -1) {
    // El separador que aparece al final es el decimal; el otro, de miles
    const decimal = lastComma > lastDot ? ',' : '.'
    const thousands = decimal === ',' ? '.' : ','
    s = s.split(thousands).join('').replace(decimal, '.')
  } else if (lastComma > -1) {
    s = s.split(',').length > 2 ? s.split(',').join('') : s.replace(',', '.')
  } else if (s.split('.').length > 2) {
    s = s.split('.').join('') // "1.000.000"
  }

  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN
  return Number(s)
}

const formatter = new Intl.NumberFormat('es', { maximumFractionDigits: 4 })

/** Formatea un número para mostrarlo: 1234.5 -> "1234,5" (máx. 4 decimales). */
export function formatNumber(n) {
  if (!Number.isFinite(n)) return '—'
  // Evita "-0" y restos de coma flotante (0.1 + 0.2)
  const clean = Math.abs(n) < 1e-12 ? 0 : Number(n.toPrecision(12))
  return formatter.format(clean)
}

/** Redondea a céntimos: 10.005 -> 10.01 */
export function roundMoney(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

const moneyFormatter = new Intl.NumberFormat('es', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' })

/** Formatea un importe con 2 decimales: 1234.5 -> "1234,50" */
export function formatMoney(n) {
  if (!Number.isFinite(n)) return '—'
  return moneyFormatter.format(Math.abs(n) < 0.005 ? 0 : n)
}

const preciseFormatter = new Intl.NumberFormat('es', { maximumSignificantDigits: 10 })

/**
 * Formatea con hasta 10 cifras significativas (para conversiones, donde
 * hay valores muy pequeños o muy grandes). Usa notación científica fuera de rango.
 */
export function formatPrecise(n) {
  if (!Number.isFinite(n)) return '—'
  if (n === 0 || Math.abs(n) < 1e-12) return '0'
  const abs = Math.abs(n)
  if (abs < 1e-6 || abs >= 1e15) {
    return n.toExponential(6).replace(/\.?0+e/, 'e').replace('.', ',').replace('e+', ' × 10^').replace('e-', ' × 10^-')
  }
  return preciseFormatter.format(Number(n.toPrecision(12)))
}
