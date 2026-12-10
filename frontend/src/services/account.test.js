import { describe, it, expect } from 'vitest'
import { timeLeft } from './account.js'

describe('timeLeft', () => {
  const now = Date.UTC(2026, 0, 1)
  const at = (h) => new Date(now + h * 3_600_000).toISOString()
  it('redondea al valor más cercano', () => {
    expect(timeLeft(at(5 * 24 - 0.01), now)).toBe('en 5 días') // recién guardado
    expect(timeLeft(at(40), now)).toBe('en 2 días')
    expect(timeLeft(at(24), now)).toBe('en 1 día')
    expect(timeLeft(at(5.2), now)).toBe('en 5 horas')
    expect(timeLeft(at(1.2), now)).toBe('en 1 hora')
    expect(timeLeft(at(0.3), now)).toBe('en menos de una hora')
  })
})
