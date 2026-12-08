import { describe, it, expect } from 'vitest'
import { getTransform, removeAccents, transforms } from './transforms.js'

const t = (id, s) => getTransform(id).fn(s)

describe('transformaciones', () => {
  it('mayúsculas y minúsculas con tildes y ñ', () => {
    expect(t('upper', 'canción de españa')).toBe('CANCIÓN DE ESPAÑA')
    expect(t('lower', 'ÁRBOL ÑANDÚ')).toBe('árbol ñandú')
  })
  it('tipo oración', () => {
    expect(t('sentence', 'HOLA MUNDO. ¿QUÉ TAL? bien!\nnueva línea')).toBe('Hola mundo. ¿Qué tal? Bien!\nNueva línea')
  })
  it('tipo título', () => {
    expect(t('title', 'el ÁRBOL de la vida')).toBe('El Árbol De La Vida')
    expect(t('title', 'josé-maría (ñoño)')).toBe('José-María (Ñoño)')
  })
  it('invertir y alternar', () => {
    expect(t('invert', 'Hola Ñu')).toBe('hOLA ñU')
    expect(t('alternate', 'hola mundo')).toBe('hOlA mUnDo')
  })
  it('quitar tildes conserva la ñ', () => {
    expect(removeAccents('Canción, pingüino, ESPAÑA, mañana')).toBe('Cancion, pinguino, ESPAÑA, mañana')
  })
  it('espacios y saltos de línea', () => {
    expect(t('spaces', '  hola    mundo  \n\n\n\n  adiós  ')).toBe('hola mundo\n\nadiós')
    expect(t('lines', 'uno\ndos\r\n\n tres')).toBe('uno dos tres')
  })
  it('al revés respeta emojis', () => {
    expect(t('reverse', 'abc 👋🏽')).toBe('👋🏽 cba')
  })
  it('slug, camelCase y snake_case', () => {
    expect(t('slug', '¡Hola, Mundo! Año 2026 — Café')).toBe('hola-mundo-ano-2026-cafe')
    expect(t('camel', 'nombre del usuario')).toBe('nombreDelUsuario')
    expect(t('snake', 'Nombre del Usuario')).toBe('nombre_del_usuario')
    expect(t('snake', 'miVariableRara')).toBe('mi_variable_rara')
  })
  it('todas aceptan texto vacío', () => {
    transforms.forEach((tr) => expect(tr.fn('')).toBe(''))
  })
})
