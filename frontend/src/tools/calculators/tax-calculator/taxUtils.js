import { roundMoney } from '../../../utils/numbers.js'

/**
 * Tasas generales de IVA (o equivalente) de referencia.
 * Las leyes cambian: revisar periódicamente. Última revisión: diciembre de 2026.
 */
export const presetRates = [
  { country: 'España', tax: 'IVA', rate: 21 },
  { country: 'México', tax: 'IVA', rate: 16 },
  { country: 'Colombia', tax: 'IVA', rate: 19 },
  { country: 'Argentina', tax: 'IVA', rate: 21 },
  { country: 'Chile', tax: 'IVA', rate: 19 },
  { country: 'Perú', tax: 'IGV', rate: 18 },
  { country: 'Ecuador', tax: 'IVA', rate: 15 },
  { country: 'Uruguay', tax: 'IVA', rate: 22 },
]

/** Devuelve un mensaje de error o null. */
export function validateTax(amount, rate) {
  if (amount < 0) return { field: 'amount', message: 'El importe no puede ser negativo.' }
  if (amount > 1e13) return { field: 'amount', message: 'El importe es demasiado grande.' }
  if (rate < 0) return { field: 'rate', message: 'La tasa no puede ser negativa.' }
  if (rate > 100) return { field: 'rate', message: 'La tasa debe estar entre 0 y 100 %.' }
  return null
}

/**
 * mode "add":    el importe NO incluye el impuesto (precio neto -> total).
 * mode "remove": el importe YA incluye el impuesto (total -> precio neto).
 * Los resultados se redondean a céntimos y siempre cumplen base + impuesto = total.
 */
export function calculateTax(amount, rate, mode = 'add') {
  if (mode === 'add') {
    const base = roundMoney(amount)
    const tax = roundMoney((base * rate) / 100)
    return { base, tax, total: roundMoney(base + tax) }
  }
  const total = roundMoney(amount)
  const base = roundMoney(total / (1 + rate / 100))
  return { base, tax: roundMoney(total - base), total }
}
