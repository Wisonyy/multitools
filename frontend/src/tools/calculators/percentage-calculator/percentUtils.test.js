import { describe, it, expect } from 'vitest'
import { getMode } from './percentUtils.js'

const run = (id, values) => getMode(id).compute(values)

describe('calculadora de porcentajes', () => {
  it('X % de Y', () => {
    expect(run('porcentaje-de', { percent: 15, number: 200 }).value).toBe(30)
    expect(run('porcentaje-de', { percent: 12.5, number: 80 }).value).toBe(10)
  })
  it('qué porcentaje es', () => {
    expect(run('que-porcentaje', { part: 30, total: 200 }).value).toBe(15)
    expect(() => run('que-porcentaje', { part: 5, total: 0 })).toThrow(/0/)
  })
  it('aumento', () => {
    const r = run('aumento', { number: 200, percent: 21 })
    expect(r.value).toBe(242)
    expect(r.sentence).toContain('aumento de 42')
  })
  it('descuento', () => {
    const r = run('descuento', { number: 80, percent: 25 })
    expect(r.value).toBe(60)
    expect(r.sentence).toContain('ahorras 20')
  })
  it('variación', () => {
    expect(run('variacion', { from: 50, to: 65 }).value).toBe(30)
    expect(run('variacion', { from: 80, to: 60 }).value).toBe(-25)
    expect(run('variacion', { from: -50, to: -25 }).value).toBe(50)
    expect(run('variacion', { from: 10, to: 10 }).sentence).toContain('ningún cambio')
    expect(() => run('variacion', { from: 0, to: 5 })).toThrow()
  })
  it('modo desconocido -> primero', () => {
    expect(getMode('xxx').id).toBe('porcentaje-de')
  })
})
