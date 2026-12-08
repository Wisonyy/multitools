import { roundMoney } from '../../../utils/numbers.js'

export const LIMITS = { maxAmount: 1e11, maxRate: 100, maxMonths: 600 }

/** Valida los datos. Devuelve { campo: mensaje } (vacío si todo está bien). */
export function validateLoan({ amount, annualRate, months }) {
  const errors = {}
  if (!(amount > 0)) errors.amount = 'El importe debe ser mayor que 0.'
  else if (amount > LIMITS.maxAmount) errors.amount = 'El importe es demasiado grande.'
  if (annualRate < 0) errors.rate = 'El interés no puede ser negativo.'
  else if (annualRate > LIMITS.maxRate) errors.rate = 'El interés debe estar entre 0 y 100 %.'
  if (!Number.isInteger(months) || months < 1) errors.term = 'El plazo debe ser de al menos 1 mes (sin decimales en meses).'
  else if (months > LIMITS.maxMonths) errors.term = 'El plazo máximo es de 50 años (600 meses).'
  return errors
}

/**
 * Cuota mensual fija (sistema francés, el más habitual):
 *   cuota = P · i / (1 − (1 + i)^−n),  con i = interés anual / 12 / 100
 * Si el interés es 0, la cuota es simplemente P / n.
 */
export function monthlyPayment(amount, annualRate, months) {
  const i = annualRate / 12 / 100
  if (i === 0) return amount / months
  return (amount * i) / (1 - Math.pow(1 + i, -months))
}

/**
 * Calcula el préstamo completo con su tabla de amortización mes a mes.
 * Los importes se redondean a céntimos; la última cuota se ajusta para
 * que el capital pendiente quede exactamente en 0.
 */
export function calculateLoan(amount, annualRate, months) {
  const i = annualRate / 12 / 100
  const payment = roundMoney(monthlyPayment(amount, annualRate, months))
  const schedule = []
  let balance = roundMoney(amount)
  let totalInterest = 0

  for (let month = 1; month <= months; month++) {
    const interest = roundMoney(balance * i)
    let principal = roundMoney(payment - interest)
    if (month === months || principal > balance) principal = balance // última cuota: liquida el resto
    const paid = roundMoney(principal + interest)
    balance = roundMoney(balance - principal)
    totalInterest = roundMoney(totalInterest + interest)
    schedule.push({ month, payment: paid, principal, interest, balance })
  }

  return {
    payment,
    totalInterest,
    totalPaid: roundMoney(amount + totalInterest),
    schedule,
  }
}

/** Agrupa la tabla mensual por años (para una vista más corta). */
export function summarizeByYear(schedule) {
  const years = []
  for (const row of schedule) {
    const index = Math.ceil(row.month / 12) - 1
    if (!years[index]) years[index] = { year: index + 1, payment: 0, principal: 0, interest: 0, balance: 0 }
    const y = years[index]
    y.payment = roundMoney(y.payment + row.payment)
    y.principal = roundMoney(y.principal + row.principal)
    y.interest = roundMoney(y.interest + row.interest)
    y.balance = row.balance
  }
  return years
}
