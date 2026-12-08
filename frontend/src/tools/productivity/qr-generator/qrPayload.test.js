import { describe, it, expect } from 'vitest'
import { buildPayload, colorWarning, contrastRatio } from './qrPayload.js'

describe('texto y enlaces', () => {
  it('vacío no genera nada', () => {
    expect(buildPayload('text', { text: '   ' }).payload).toBeNull()
  })
  it('añade https a www.', () => {
    const r = buildPayload('text', { text: 'www.ejemplo.com' })
    expect(r.payload).toBe('https://www.ejemplo.com')
    expect(r.note).toBeTruthy()
  })
  it('texto normal y demasiado largo', () => {
    expect(buildPayload('text', { text: 'Hola' }).payload).toBe('Hola')
    expect(buildPayload('text', { text: 'x'.repeat(1501) }).error).toBeTruthy()
  })
})

describe('wifi', () => {
  it('formato estándar con escape de caracteres especiales', () => {
    const r = buildPayload('wifi', { ssid: 'Casa;Pepe', password: 'clave:segura"1', security: 'WPA' })
    expect(r.payload).toBe('WIFI:T:WPA;S:Casa\\;Pepe;P:clave\\:segura\\"1;H:false;;')
  })
  it('red abierta y oculta', () => {
    expect(buildPayload('wifi', { ssid: 'Bar', security: 'nopass', hidden: true }).payload).toBe('WIFI:T:nopass;S:Bar;H:true;;')
  })
  it('valida contraseña', () => {
    expect(buildPayload('wifi', { ssid: 'X', security: 'WPA', password: '' }).error).toBeTruthy()
    expect(buildPayload('wifi', { ssid: 'X', security: 'WPA', password: '1234' }).error).toMatch(/8/)
    expect(buildPayload('wifi', { ssid: 'a'.repeat(33), security: 'nopass' }).error).toMatch(/32/)
  })
})

describe('correo y teléfono', () => {
  it('mailto con asunto codificado', () => {
    expect(buildPayload('email', { to: 'a@b.com', subject: 'Hola qué tal' }).payload).toBe('mailto:a@b.com?subject=Hola%20qu%C3%A9%20tal')
    expect(buildPayload('email', { to: 'no-es-correo' }).error).toBeTruthy()
  })
  it('teléfono', () => {
    expect(buildPayload('phone', { phone: '+34 600 12-34-56' }).payload).toBe('tel:+34600123456')
    expect(buildPayload('phone', { phone: 'abc' }).error).toBeTruthy()
  })
})

describe('colores', () => {
  it('contraste', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0)
    expect(colorWarning('#000000', '#ffffff')).toBeNull()
    expect(colorWarning('#777777', '#888888')).toMatch(/contraste/)
    expect(colorWarning('#ffffff', '#000000')).toMatch(/invertidos/)
  })
})
