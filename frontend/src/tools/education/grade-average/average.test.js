import { describe, it, expect } from 'vitest'
import { computeAverage, passes } from './average.js'

const rows = (...pairs) => pairs.map(([grade, weight = '']) => ({ grade, weight }))

describe('promedio simple', () => {
  it('ignora filas vacías y acepta coma decimal', () => {
    const r = computeAverage(rows(['7'], ['8,5'], [''], ['6']), { mode: 'simple', min: 0, max: 10 })
    expect(r.count).toBe(3)
    expect(r.average).toBe(7.17)
  })

  it('avisa de notas fuera de la escala', () => {
    const r = computeAverage(rows(['15'], ['abc']), { mode: 'simple', min: 0, max: 10 })
    expect(r.errors[0].grade).toMatch(/entre 0 y 10/)
    expect(r.errors[1].grade).toMatch(/Escribe/)
    expect(r.average).toBeNull()
  })
})

describe('promedio por porcentajes', () => {
  it('con el 100 % evaluado da la nota final', () => {
    const r = computeAverage(rows(['14', '30'], ['16', '30'], ['12', '40']), { mode: 'percent', min: 0, max: 20 })
    expect(r.average).toBe(13.8)
    expect(r.final).toBe(13.8)
  })

  it('calcula la nota necesaria en lo que falta', () => {
    // 6 en el 40 % → faltan el 60 %; para llegar a 5: (5·100 − 240) / 60 = 4,33
    const r = computeAverage(rows(['6', '40']), { mode: 'percent', min: 0, max: 10, target: 5 })
    expect(r.average).toBe(6)
    expect(r.needed).toEqual({ value: 4.33, status: 'ok', remaining: 60 })
  })

  it('detecta cuando ya está asegurado o es imposible', () => {
    expect(computeAverage(rows(['10', '80']), { mode: 'percent', target: 5 }).needed.status).toBe('done')
    expect(computeAverage(rows(['1', '80']), { mode: 'percent', target: 5 }).needed.status).toBe('impossible')
  })

  it('no permite que los porcentajes pasen de 100', () => {
    const r = computeAverage(rows(['5', '60'], ['5', '50']), { mode: 'percent' })
    expect(r.error).toMatch(/suman 110/)
    expect(computeAverage(rows(['5', '0']), { mode: 'percent' }).errors[0].weight).toMatch(/mayor que 0/)
  })
})

describe('promedio por créditos', () => {
  it('pondera por créditos', () => {
    const r = computeAverage(rows(['8', '6'], ['6', '4'], ['9', '2']), { mode: 'credits', min: 0, max: 10 })
    expect(r.average).toBe(7.5)
    expect(r.weightUsed).toBe(12)
  })
})

describe('aprobado', () => {
  it('compara con la nota mínima', () => {
    expect(passes(4.995, 5)).toBe(true) // se redondea a 2 decimales
    expect(passes(4.9, 5)).toBe(false)
  })
})
