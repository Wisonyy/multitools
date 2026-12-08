import { describe, it, expect } from 'vitest'
import { calculateLoan, monthlyPayment, summarizeByYear, validateLoan } from './loanUtils.js'

describe('monthlyPayment', () => {
  it('fórmula del sistema francés', () => {
    // 10.000 al 5 % durante 36 meses -> 299,71 (valor de referencia bancario)
    expect(monthlyPayment(10000, 5, 36)).toBeCloseTo(299.71, 2)
    // 200.000 al 3 % durante 30 años -> 843,21
    expect(monthlyPayment(200000, 3, 360)).toBeCloseTo(843.21, 2)
  })
  it('interés 0', () => {
    expect(monthlyPayment(1200, 0, 12)).toBe(100)
  })
})

describe('calculateLoan', () => {
  it('el capital pendiente termina en 0 y cuadran los totales', () => {
    for (const [p, r, n] of [[10000, 5, 36], [200000, 3, 360], [999.99, 19.9, 7], [5000, 0, 13]]) {
      const loan = calculateLoan(p, r, n)
      expect(loan.schedule).toHaveLength(n)
      expect(loan.schedule.at(-1).balance).toBe(0)
      const principalSum = loan.schedule.reduce((s, row) => s + row.principal, 0)
      expect(Math.round(principalSum * 100)).toBe(Math.round(p * 100))
      const paidSum = loan.schedule.reduce((s, row) => s + row.payment, 0)
      expect(Math.round(paidSum * 100)).toBe(Math.round(loan.totalPaid * 100))
    }
  })
  it('primer mes: interés = capital × i', () => {
    const loan = calculateLoan(10000, 6, 12)
    expect(loan.schedule[0].interest).toBe(50)
  })
  it('totales de referencia', () => {
    const loan = calculateLoan(10000, 5, 36)
    expect(loan.payment).toBe(299.71)
    expect(loan.totalInterest).toBeCloseTo(789.52, 0)
  })
})

describe('summarizeByYear', () => {
  it('agrupa en años', () => {
    const loan = calculateLoan(10000, 5, 30)
    const years = summarizeByYear(loan.schedule)
    expect(years).toHaveLength(3)
    expect(years.at(-1).balance).toBe(0)
  })
})

describe('validateLoan', () => {
  it('detecta errores', () => {
    expect(validateLoan({ amount: 0, annualRate: 5, months: 12 }).amount).toBeTruthy()
    expect(validateLoan({ amount: 100, annualRate: 150, months: 12 }).rate).toBeTruthy()
    expect(validateLoan({ amount: 100, annualRate: 5, months: 0 }).term).toBeTruthy()
    expect(validateLoan({ amount: 100, annualRate: 5, months: 601 }).term).toBeTruthy()
    expect(validateLoan({ amount: 100, annualRate: 5, months: 1.5 }).term).toBeTruthy()
    expect(validateLoan({ amount: 100, annualRate: 5, months: 12 })).toEqual({})
  })
})
