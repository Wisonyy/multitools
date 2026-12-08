import { describe, it, expect } from 'vitest'
import { formatUuid, generateUuids, uuidV4, uuidV7, uuidV7Date, validateUuid } from './uuidUtils.js'

const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('generación', () => {
  it('v4 tiene el formato correcto', () => {
    for (let i = 0; i < 200; i++) expect(uuidV4()).toMatch(V4)
  })
  it('v7 tiene el formato correcto y guarda la fecha', () => {
    const ts = Date.UTC(2026, 11, 7, 12, 0, 0)
    const id = uuidV7(ts)
    expect(id).toMatch(V7)
    expect(uuidV7Date(id).getTime()).toBe(ts)
  })
  it('no hay duplicados en 2000 v4 ni en 1000 v7', () => {
    expect(new Set(generateUuids(4, 1000).concat(generateUuids(4, 1000))).size).toBe(2000)
    expect(new Set(generateUuids(7, 1000)).size).toBe(1000)
  })
  it('una lista v7 sale ordenada', () => {
    const list = generateUuids(7, 500)
    expect([...list].sort()).toEqual(list)
  })
  it('limita la cantidad', () => {
    expect(() => generateUuids(4, 0)).toThrow()
    expect(() => generateUuids(4, 1001)).toThrow()
    expect(() => generateUuids(4, 2.5)).toThrow()
  })
})

describe('formatUuid', () => {
  const id = '0193a1b2-c3d4-4e5f-8a6b-7c8d9e0f1a2b'
  it('aplica las opciones', () => {
    expect(formatUuid(id)).toBe(id)
    expect(formatUuid(id, { uppercase: true })).toBe(id.toUpperCase())
    expect(formatUuid(id, { hyphens: false })).toBe(id.replace(/-/g, ''))
    expect(formatUuid(id, { braces: true })).toBe(`{${id}}`)
  })
})

describe('validateUuid', () => {
  it('detecta versiones', () => {
    expect(validateUuid(uuidV4())).toMatchObject({ valid: true, version: 4 })
    expect(validateUuid(uuidV7())).toMatchObject({ valid: true, version: 7 })
  })
  it('acepta mayúsculas, sin guiones y con llaves', () => {
    const id = uuidV4()
    expect(validateUuid(id.toUpperCase()).valid).toBe(true)
    expect(validateUuid(id.replace(/-/g, '')).valid).toBe(true)
    expect(validateUuid(`{${id}}`).valid).toBe(true)
    expect(validateUuid(`  ${id}  `).normalized).toBe(id)
  })
  it('rechaza textos no válidos', () => {
    expect(validateUuid('').valid).toBe(false)
    expect(validateUuid('hola').valid).toBe(false)
    expect(validateUuid('0193a1b2-c3d4-4e5f-8a6b-7c8d9e0f1a2').valid).toBe(false) // falta un carácter
    expect(validateUuid('{0193a1b2-c3d4-4e5f-8a6b-7c8d9e0f1a2b').valid).toBe(false)
    expect(validateUuid('0193a1b2-c3d4-0e5f-8a6b-7c8d9e0f1a2b').valid).toBe(false) // versión 0
  })
  it('UUID nulo', () => {
    expect(validateUuid('00000000-0000-0000-0000-000000000000')).toMatchObject({ valid: true, version: 0 })
  })
})
