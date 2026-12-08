import { describe, it, expect } from 'vitest'
import { analyzeText, formatMinutes } from './textStats.js'

describe('analyzeText', () => {
  it('texto vacío', () => {
    const r = analyzeText('')
    expect([r.words, r.characters, r.sentences, r.paragraphs, r.lines]).toEqual([0, 0, 0, 0, 0])
  })
  it('cuenta palabras con tildes, ñ y signos', () => {
    const r = analyzeText('¡Hola, señor Muñoz! ¿Qué tal está?')
    expect(r.words).toBe(6)
    expect(r.sentences).toBe(2)
  })
  it('caracteres con y sin espacios (emoji cuenta como 1)', () => {
    const r = analyzeText('Hola 👋 mundo')
    expect(r.characters).toBe(12)
    expect(r.charactersNoSpaces).toBe(10)
  })
  it('párrafos y líneas', () => {
    const r = analyzeText('Primer párrafo.\nSegunda línea.\n\nSegundo párrafo.\n\n\nTercero.')
    expect(r.paragraphs).toBe(3)
    expect(r.lines).toBe(7)
  })
  it('palabras clave sin palabras vacías', () => {
    const r = analyzeText('El gato come. El gato duerme. La casa del gato es grande.')
    expect(r.keywords[0]).toMatchObject({ word: 'gato', count: 3 })
    expect(r.keywords.some((k) => ['el', 'la', 'del', 'es'].includes(k.word))).toBe(false)
  })
  it('tiempo de lectura', () => {
    const text = Array(400).fill('palabra').join(' ')
    expect(analyzeText(text).readingTime).toBe('2 min')
  })
  it('números cuentan como palabras', () => {
    expect(analyzeText('Tengo 3 gatos y 2 perros').words).toBe(6)
  })
})

describe('formatMinutes', () => {
  it('formatea', () => {
    expect(formatMinutes(0)).toBe('0 min')
    expect(formatMinutes(0.4)).toBe('menos de 1 min')
    expect(formatMinutes(5.2)).toBe('5 min')
    expect(formatMinutes(65)).toBe('1 h 5 min')
    expect(formatMinutes(120)).toBe('2 h')
  })
})
