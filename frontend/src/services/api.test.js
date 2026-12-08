import { describe, it, expect } from 'vitest'
import { messageForStatus } from './api.js'

describe('mensajes del servidor', () => {
  it('usa el detalle del servidor si existe', () => {
    expect(messageForStatus(400, 'El PDF está dañado.')).toBe('El PDF está dañado.')
  })
  it('da mensajes claros por código', () => {
    expect(messageForStatus(413)).toMatch(/grande/)
    expect(messageForStatus(503)).toMatch(/ocupado/)
    expect(messageForStatus(500)).toMatch(/servidor/)
  })
})
