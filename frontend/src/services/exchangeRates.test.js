import { describe, it, expect } from 'vitest'
import { convertCurrency, parseRatesResponse } from './exchangeRates.js'

const sample = { amount: 1, base: 'EUR', date: '2026-12-07', rates: { USD: 1.0865, MXN: 21.517, JPY: 174.3 } }

describe('parseRatesResponse', () => {
  it('añade la moneda base con tipo 1', () => {
    const r = parseRatesResponse(sample)
    expect(r.rates.EUR).toBe(1)
    expect(r.rates.USD).toBe(1.0865)
    expect(r.date).toBe('2026-12-07')
  })
  it('descarta valores sospechosos', () => {
    const r = parseRatesResponse({ ...sample, rates: { USD: 1.1, BAD: -3, xx: 2, '<script>': 1, NAN: 'abc' } })
    expect(Object.keys(r.rates).sort()).toEqual(['EUR', 'USD'])
  })
  it('rechaza respuestas inválidas', () => {
    expect(() => parseRatesResponse(null)).toThrow()
    expect(() => parseRatesResponse({ message: 'not found' })).toThrow()
    expect(() => parseRatesResponse({ ...sample, date: 'ayer' })).toThrow()
    expect(() => parseRatesResponse({ ...sample, rates: {} })).toThrow()
  })
})

describe('convertCurrency', () => {
  const { rates } = parseRatesResponse(sample)
  it('desde y hacia la base', () => {
    expect(convertCurrency(100, 'EUR', 'USD', rates)).toBeCloseTo(108.65, 6)
    expect(convertCurrency(108.65, 'USD', 'EUR', rates)).toBeCloseTo(100, 6)
  })
  it('entre dos monedas que no son la base (tipo cruzado)', () => {
    expect(convertCurrency(1, 'USD', 'MXN', rates)).toBeCloseTo(21.517 / 1.0865, 9)
  })
  it('misma moneda', () => {
    expect(convertCurrency(50, 'JPY', 'JPY', rates)).toBe(50)
  })
  it('moneda desconocida', () => {
    expect(() => convertCurrency(1, 'USD', 'COP', rates)).toThrow()
  })
})
