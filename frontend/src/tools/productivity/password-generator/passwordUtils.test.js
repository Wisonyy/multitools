import { describe, it, expect } from 'vitest'
import {
  AMBIGUOUS, CHARSETS, estimateEntropy, generatePassword, secureRandomInt, strengthLabel, validateOptions,
} from './passwordUtils.js'

const base = { length: 16, upper: true, lower: true, numbers: true, symbols: true, excludeAmbiguous: false }

describe('secureRandomInt', () => {
  it('siempre dentro del rango y cubre todos los valores', () => {
    const seen = new Set()
    for (let i = 0; i < 2000; i++) {
      const n = secureRandomInt(7)
      expect(n).toBeGreaterThanOrEqual(0)
      expect(n).toBeLessThan(7)
      seen.add(n)
    }
    expect(seen.size).toBe(7)
  })
  it('distribución aproximadamente uniforme', () => {
    const counts = new Array(10).fill(0)
    for (let i = 0; i < 20000; i++) counts[secureRandomInt(10)]++
    counts.forEach((c) => expect(c).toBeGreaterThan(1700)) // esperado 2000
  })
})

describe('generatePassword', () => {
  it('respeta la longitud', () => {
    for (const length of [4, 12, 64, 128]) expect(generatePassword({ ...base, length })).toHaveLength(length)
  })
  it('incluye al menos un carácter de cada tipo elegido', () => {
    for (let i = 0; i < 200; i++) {
      const p = generatePassword({ ...base, length: 4 })
      expect([...p].some((c) => CHARSETS.upper.includes(c))).toBe(true)
      expect([...p].some((c) => CHARSETS.lower.includes(c))).toBe(true)
      expect([...p].some((c) => CHARSETS.numbers.includes(c))).toBe(true)
      expect([...p].some((c) => CHARSETS.symbols.includes(c))).toBe(true)
    }
  })
  it('solo usa los tipos elegidos', () => {
    const p = generatePassword({ ...base, upper: false, symbols: false, length: 100 })
    expect(p).toMatch(/^[a-z0-9]+$/)
  })
  it('excluye caracteres ambiguos', () => {
    for (let i = 0; i < 50; i++) {
      const p = generatePassword({ ...base, length: 128, excludeAmbiguous: true })
      expect([...p].some((c) => AMBIGUOUS.includes(c))).toBe(false)
    }
  })
  it('no repite contraseñas', () => {
    const set = new Set(Array.from({ length: 500 }, () => generatePassword(base)))
    expect(set.size).toBe(500)
  })
  it('lanza error con opciones inválidas', () => {
    expect(() => generatePassword({ ...base, upper: false, lower: false, numbers: false, symbols: false })).toThrow(/al menos un tipo/)
    expect(() => generatePassword({ ...base, length: 3 })).toThrow(/entre 4 y 128/)
    expect(() => generatePassword({ ...base, length: 129 })).toThrow()
  })
})

describe('entropía y fuerza', () => {
  it('calcula bits', () => {
    expect(estimateEntropy({ ...base, upper: false, lower: false, symbols: false, length: 10 })).toBe(33) // 10 × log2(10)
    expect(estimateEntropy({ ...base, length: 16 })).toBeGreaterThan(90)
  })
  it('etiquetas', () => {
    expect(strengthLabel(30).label).toBe('Débil')
    expect(strengthLabel(50).label).toBe('Aceptable')
    expect(strengthLabel(70).label).toBe('Fuerte')
    expect(strengthLabel(100).label).toBe('Muy fuerte')
  })
  it('validateOptions ok', () => {
    expect(validateOptions(base)).toBeNull()
  })
})
