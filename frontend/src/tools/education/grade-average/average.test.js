import { describe, it, expect } from 'vitest'
import { computeAverage, computeCumulative, computeUnits, effectiveTarget, passes, roundHalfUp } from './average.js'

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

describe('por unidades', () => {
  const ev = (grade, weight) => ({ grade, weight })

  it('curso completo de 3 unidades (examen 50 % + continua 50 %)', () => {
    const units = [
      { weight: '30', evals: [ev('12', '50'), ev('14', '50')] },
      { weight: '30', evals: [ev('10', '50'), ev('16', '50')] },
      { weight: '40', evals: [ev('11', '50'), ev('13', '50')] },
    ]
    const r = computeUnits(units, { min: 0, max: 20, target: 10.5 })
    expect(r.units.map((u) => u.average)).toEqual([13, 13, 12])
    expect(r.final).toBe(12.6)
    expect(r.needed).toBeNull()
  })

  it('con notas pendientes calcula lo que falta', () => {
    // U1 (30 %) completa con 12; U2 (30 %) solo la mitad con 8; U3 (40 %) pendiente
    const units = [
      { weight: '30', evals: [ev('12', '100')] },
      { weight: '30', evals: [ev('8', '50'), ev('', '50')] },
      { weight: '40', evals: [ev('', '100')] },
    ]
    const r = computeUnits(units, { min: 0, max: 20, target: 10.5 })
    expect(r.evaluated).toBe(45) // 30 + 15
    expect(r.average).toBe(10.67) // (360 + 120) / 45
    // (10,5·100 − 480) / 55 = 10,36
    expect(r.needed).toEqual({ value: 10.36, status: 'ok', remaining: 55 })
  })

  it('valida porcentajes dentro de la unidad y entre unidades', () => {
    expect(computeUnits([{ weight: '50', evals: [ev('10', '60'), ev('10', '60')] }]).errors[0].sum).toMatch(/120/)
    expect(computeUnits([{ weight: '70', evals: [ev('10', '100')] }, { weight: '40', evals: [] }]).error).toMatch(/110/)
    expect(computeUnits([{ weight: '', evals: [ev('10', '100')] }]).errors[0].weight).toBeTruthy()
    expect(computeUnits([{ weight: '50', evals: [ev('25', '100')] }], { max: 20 }).errors[0].evals[0].grade).toMatch(/0 y 20/)
  })

  it('redondeo: 10,5 sube a 11 y baja la nota necesaria medio punto', () => {
    expect(roundHalfUp(10.5)).toBe(11)
    expect(roundHalfUp(10.49)).toBe(10)
    expect(roundHalfUp(10.495)).toBe(11) // primero se redondea a 2 decimales (10,50)
    expect(effectiveTarget(11, true)).toBe(10.5)
    expect(effectiveTarget(11, false)).toBe(11)
  })

  it('promedio acumulado de varios ciclos', () => {
    const cycle = computeAverage(rows(['14', '4'], ['12', '3'], ['16', '5']), { mode: 'credits', min: 0, max: 20 })
    expect(cycle.average).toBe(14.33)
    // (13·60 + 14,33·12) / 72
    expect(computeCumulative({ average: '13', credits: '60' }, cycle).value).toBe(13.22)
    expect(computeCumulative({ average: '', credits: '' }, cycle).value).toBeNull()
    expect(computeCumulative({ average: '25', credits: '60' }, cycle).errors.average).toBeTruthy()
  })
})
