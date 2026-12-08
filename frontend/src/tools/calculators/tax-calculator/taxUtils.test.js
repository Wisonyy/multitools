import { describe, it, expect } from 'vitest'
import { calculateTax, validateTax } from './taxUtils.js'

describe('calculateTax', () => {
  it('añadir impuesto', () => {
    expect(calculateTax(100, 21, 'add')).toEqual({ base: 100, tax: 21, total: 121 })
    expect(calculateTax(19.99, 16, 'add')).toEqual({ base: 19.99, tax: 3.2, total: 23.19 })
  })
  it('quitar impuesto', () => {
    expect(calculateTax(121, 21, 'remove')).toEqual({ base: 100, tax: 21, total: 121 })
    expect(calculateTax(50, 19, 'remove')).toEqual({ base: 42.02, tax: 7.98, total: 50 })
  })
  it('base + impuesto = total siempre', () => {
    for (const amount of [0.01, 9.99, 33.33, 1234.56, 99999.99]) {
      for (const rate of [4, 10.5, 16, 18, 21, 22]) {
        for (const mode of ['add', 'remove']) {
          const r = calculateTax(amount, rate, mode)
          expect(Math.round((r.base + r.tax) * 100)).toBe(Math.round(r.total * 100))
        }
      }
    }
  })
  it('tasa 0', () => {
    expect(calculateTax(80, 0, 'remove')).toEqual({ base: 80, tax: 0, total: 80 })
  })
})

describe('validateTax', () => {
  it('detecta valores fuera de rango', () => {
    expect(validateTax(-1, 21).field).toBe('amount')
    expect(validateTax(10, 150).field).toBe('rate')
    expect(validateTax(10, -5).field).toBe('rate')
    expect(validateTax(10, 21)).toBeNull()
  })
})
