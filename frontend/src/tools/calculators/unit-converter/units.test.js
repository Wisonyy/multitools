import { describe, it, expect } from 'vitest'
import { convert, getQuantity, getUnit, quantities, validateValue } from './units.js'
import { formatPrecise } from '../../../utils/numbers.js'

const c = (q, value, from, to) => {
  const quantity = getQuantity(q)
  return convert(value, getUnit(quantity, from), getUnit(quantity, to))
}

describe('convert', () => {
  it('longitud', () => {
    expect(c('longitud', 1, 'mi', 'km')).toBeCloseTo(1.609344, 9)
    expect(c('longitud', 12, 'in', 'ft')).toBeCloseTo(1, 9)
    expect(c('longitud', 1, 'km', 'm')).toBe(1000)
  })
  it('peso', () => {
    expect(c('peso', 1, 'kg', 'lb')).toBeCloseTo(2.20462262, 7)
    expect(c('peso', 16, 'oz', 'lb')).toBeCloseTo(1, 9)
  })
  it('temperatura', () => {
    expect(c('temperatura', 100, 'c', 'f')).toBeCloseTo(212, 9)
    expect(c('temperatura', 32, 'f', 'c')).toBeCloseTo(0, 9)
    expect(c('temperatura', 0, 'k', 'c')).toBeCloseTo(-273.15, 9)
    expect(c('temperatura', -40, 'c', 'f')).toBeCloseTo(-40, 9)
  })
  it('volumen, área, velocidad, tiempo y datos', () => {
    expect(c('volumen', 1, 'gal', 'l')).toBeCloseTo(3.785411784, 9)
    expect(c('area', 1, 'ha', 'm2')).toBe(10000)
    expect(c('velocidad', 100, 'kmh', 'mph')).toBeCloseTo(62.1371192, 6)
    expect(c('tiempo', 2, 'h', 'min')).toBeCloseTo(120, 9)
    expect(c('datos', 1, 'GiB', 'MiB')).toBe(1024)
    expect(c('datos', 1, 'B', 'bit')).toBe(8)
  })
  it('ida y vuelta devuelve el valor original en todas las unidades', () => {
    for (const q of quantities) {
      for (const a of q.units) {
        for (const b of q.units) {
          expect(convert(convert(37.5, a, b), b, a)).toBeCloseTo(37.5, 6)
        }
      }
    }
  })
  it('ids de unidad únicos dentro de cada magnitud y defaults válidos', () => {
    for (const q of quantities) {
      const ids = q.units.map((u) => u.id)
      expect(new Set(ids).size).toBe(ids.length)
      q.defaults.forEach((d) => expect(ids).toContain(d))
    }
  })
})

describe('validateValue', () => {
  it('cero absoluto y negativos', () => {
    const t = getQuantity('temperatura')
    expect(validateValue(-300, t, getUnit(t, 'c'))).toMatch(/cero absoluto/)
    expect(validateValue(-10, t, getUnit(t, 'c'))).toBeNull()
    expect(validateValue(-1, t, getUnit(t, 'k'))).toMatch(/cero absoluto/)
    const l = getQuantity('longitud')
    expect(validateValue(-5, l, getUnit(l, 'm'))).toMatch(/negativo/)
  })
})

describe('formatPrecise', () => {
  it('formatea valores grandes, pequeños y normales', () => {
    expect(formatPrecise(1609.344)).toBe('1609,344')
    expect(formatPrecise(0.000621371192)).toBe('0,000621371192')
    expect(formatPrecise(1 / 3)).toBe('0,3333333333')
    expect(formatPrecise(1e-9)).toBe('1 × 10^-9')
    expect(formatPrecise(0)).toBe('0')
  })
})
