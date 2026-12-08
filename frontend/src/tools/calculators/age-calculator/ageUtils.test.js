import { describe, it, expect } from 'vitest'
import { parseDate, validateDates, calculateAge, toInputValue } from './ageUtils.js'

const age = (birth, ref) => calculateAge(parseDate(birth), parseDate(ref))

describe('parseDate', () => {
  it('acepta fechas válidas', () => {
    expect(toInputValue(parseDate('2000-05-17'))).toBe('2000-05-17')
  })
  it('rechaza fechas imposibles o mal escritas', () => {
    expect(parseDate('2023-02-30')).toBeNull()
    expect(parseDate('2023-13-01')).toBeNull()
    expect(parseDate('17/05/2000')).toBeNull()
    expect(parseDate('')).toBeNull()
  })
})

describe('validateDates', () => {
  it('exige fecha de nacimiento', () => {
    expect(validateDates('', '2026-01-01')).toMatch(/Introduce/)
  })
  it('rechaza nacimiento futuro', () => {
    expect(validateDates('2030-01-01', '2026-01-01')).toMatch(/posterior/)
  })
  it('rechaza antes de 1900', () => {
    expect(validateDates('1899-12-31', '2026-01-01')).toMatch(/1900/)
  })
  it('acepta fechas correctas', () => {
    expect(validateDates('2000-01-01', '2026-01-01')).toBeNull()
  })
})

describe('calculateAge', () => {
  it('caso simple', () => {
    const r = age('2000-05-17', '2026-12-07')
    expect([r.years, r.months, r.days]).toEqual([26, 6, 20])
  })
  it('el día del cumpleaños', () => {
    const r = age('2000-12-07', '2026-12-07')
    expect([r.years, r.months, r.days]).toEqual([26, 0, 0])
    expect(r.isBirthdayToday).toBe(true)
    expect(r.daysToNextBirthday).toBe(0)
  })
  it('un día antes del cumpleaños', () => {
    const r = age('2000-12-08', '2026-12-07')
    expect([r.years, r.months, r.days]).toEqual([25, 11, 29])
    expect(r.daysToNextBirthday).toBe(1)
    expect(r.nextAge).toBe(26)
  })
  it('nacido a fin de mes (31 ene -> 1 mar)', () => {
    const r = age('2026-01-31', '2026-03-01')
    expect([r.years, r.months, r.days]).toEqual([0, 1, 1])
    expect(r.totalDays).toBe(29)
  })
  it('nacido el 29 de febrero', () => {
    const r = age('2000-02-29', '2026-02-28')
    expect([r.years, r.months, r.days]).toEqual([26, 0, 0])
    const r2 = age('2000-02-29', '2026-03-01')
    expect(r2.daysToNextBirthday).toBe(364) // 28 feb 2027
  })
  it('totales', () => {
    const r = age('2026-01-01', '2026-12-31')
    expect(r.totalDays).toBe(364)
    expect(r.totalWeeks).toBe(52)
    expect(r.totalMonths).toBe(11)
  })
  it('misma fecha = 0', () => {
    const r = age('2026-12-07', '2026-12-07')
    expect([r.years, r.months, r.days, r.totalDays]).toEqual([0, 0, 0, 0])
    expect(r.isBirthdayToday).toBe(false)
  })
})
