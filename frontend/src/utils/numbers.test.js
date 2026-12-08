import { describe, it, expect } from 'vitest'
import { parseNumber, formatNumber } from './numbers.js'

describe('parseNumber', () => {
  it('vacío -> null', () => {
    expect(parseNumber('')).toBeNull()
    expect(parseNumber('  ')).toBeNull()
  })
  it('enteros y decimales con punto o coma', () => {
    expect(parseNumber('200')).toBe(200)
    expect(parseNumber('12,5')).toBe(12.5)
    expect(parseNumber('12.5')).toBe(12.5)
    expect(parseNumber('-3,25')).toBe(-3.25)
    expect(parseNumber(',5')).toBe(0.5)
  })
  it('separadores de miles', () => {
    expect(parseNumber('1.234,5')).toBe(1234.5)
    expect(parseNumber('1,234.5')).toBe(1234.5)
    expect(parseNumber('1.000.000')).toBe(1000000)
    expect(parseNumber('1 000')).toBe(1000)
  })
  it('texto no numérico -> NaN', () => {
    expect(parseNumber('abc')).toBeNaN()
    expect(parseNumber('12a')).toBeNaN()
    expect(parseNumber('1-2')).toBeNaN()
  })
})

describe('formatNumber', () => {
  it('formatea en español y limpia errores de coma flotante', () => {
    expect(formatNumber(0.1 + 0.2)).toBe('0,3')
    expect(formatNumber(12.5)).toBe('12,5')
    expect(formatNumber(-0)).toBe('0')
    expect(formatNumber(1 / 3)).toBe('0,3333')
  })
})

describe('formatMoney', () => {
  it('siempre 2 decimales y separador de miles', async () => {
    const { formatMoney } = await import('./numbers.js')
    expect(formatMoney(3596.5)).toBe('3.596,50')
    expect(formatMoney(10789.54)).toBe('10.789,54')
    expect(formatMoney(0.001)).toBe('0,00')
  })
})
