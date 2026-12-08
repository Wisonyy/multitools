import { describe, it, expect } from 'vitest'
import { normalizeText, filterTools } from './search.js'

const sample = [
  { slug: 'a', name: 'Unir PDF', description: 'Combina PDF', category: 'pdf', keywords: ['juntar'] },
  { slug: 'b', name: 'Calculadora de préstamos', description: 'Cuota mensual', category: 'calculadoras', keywords: ['hipoteca'] },
  { slug: 'c', name: 'Cronómetro', description: 'Mide el tiempo', category: 'productividad', keywords: [] },
]

describe('normalizeText', () => {
  it('quita tildes y pasa a minúsculas', () => {
    expect(normalizeText('  Cronómetro PRÉSTAMOS ')).toBe('cronometro prestamos')
  })
})

describe('filterTools', () => {
  it('devuelve todo sin filtros', () => {
    expect(filterTools(sample)).toHaveLength(3)
  })
  it('busca sin importar tildes', () => {
    expect(filterTools(sample, { query: 'prestamos' }).map((t) => t.slug)).toEqual(['b'])
    expect(filterTools(sample, { query: 'CRONOMETRO' }).map((t) => t.slug)).toEqual(['c'])
  })
  it('busca en palabras clave', () => {
    expect(filterTools(sample, { query: 'hipoteca' }).map((t) => t.slug)).toEqual(['b'])
  })
  it('filtra por categoría', () => {
    expect(filterTools(sample, { category: 'pdf' }).map((t) => t.slug)).toEqual(['a'])
  })
  it('combina categoría y texto', () => {
    expect(filterTools(sample, { query: 'pdf', category: 'calculadoras' })).toHaveLength(0)
  })
  it('exige que aparezcan todas las palabras', () => {
    expect(filterTools(sample, { query: 'unir pdf' }).map((t) => t.slug)).toEqual(['a'])
    expect(filterTools(sample, { query: 'unir hipoteca' })).toHaveLength(0)
  })
})
