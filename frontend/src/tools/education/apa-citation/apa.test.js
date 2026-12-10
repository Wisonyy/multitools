import { describe, it, expect } from 'vitest'
import { buildInTextCitation, buildReference, formatAuthorList, formatDate, initials, missingFields, normalizeDoi, referenceHtml, referenceText, sortReferences } from './apa.js'

const person = (last, first) => ({ type: 'person', last, first })
const text = (source, lang) => referenceText(buildReference(source, lang))

describe('autores', () => {
  it('iniciales con nombres compuestos y guiones', () => {
    expect(initials('Gabriel José')).toBe('G. J.')
    expect(initials('jean-paul')).toBe('J.-P.')
  })

  it('uno, dos, varios y más de 20 autores', () => {
    const a = person('García', 'Ana')
    const b = person('López', 'Luis')
    const c = person('Pérez', 'Marta')
    expect(formatAuthorList([a], 'es')).toBe('García, A.')
    expect(formatAuthorList([a, b], 'es')).toBe('García, A. y López, L.')
    expect(formatAuthorList([a, b], 'en')).toBe('García, A., & López, L.')
    expect(formatAuthorList([a, b, c], 'es')).toBe('García, A., López, L. y Pérez, M.')
    expect(formatAuthorList([a, b, c], 'en')).toBe('García, A., López, L., & Pérez, M.')
    const many = Array.from({ length: 22 }, (_, i) => person(`Autor${i + 1}`, 'X'))
    const list = formatAuthorList(many, 'es')
    expect(list).toMatch(/^Autor1, X\., .*Autor19, X\., \. \. \. Autor22, X\.$/)
    expect(list).not.toContain('Autor20')
  })
})

describe('fechas y DOI', () => {
  it('formatea fechas en español e inglés', () => {
    expect(formatDate({ year: '2024', month: 3, day: 5 }, 'es')).toBe('(2024, 5 de marzo)')
    expect(formatDate({ year: '2024', month: 3, day: 5 }, 'en')).toBe('(2024, March 5)')
    expect(formatDate({}, 'es')).toBe('(s.f.)')
    expect(formatDate({}, 'en')).toBe('(n.d.)')
  })

  it('normaliza el DOI', () => {
    expect(normalizeDoi('doi:10.1037/0000165-000')).toBe('https://doi.org/10.1037/0000165-000')
    expect(normalizeDoi('https://dx.doi.org/10.1000/xyz')).toBe('https://doi.org/10.1000/xyz')
    expect(normalizeDoi('no es un doi')).toBe('')
  })
})

describe('referencias', () => {
  it('libro con edición, en español e inglés', () => {
    const book = { type: 'book', authors: [person('García Márquez', 'Gabriel')], year: '2015', title: 'Cien años de soledad', edition: '3', publisher: 'Penguin Random House' }
    expect(text(book, 'es')).toBe('García Márquez, G. (2015). Cien años de soledad (3.ª ed.). Penguin Random House.')
    expect(text(book, 'en')).toBe('García Márquez, G. (2015). Cien años de soledad (3rd ed.). Penguin Random House.')
    const parts = buildReference(book, 'es')
    expect(parts.find((p) => p.italic).text).toBe('Cien años de soledad')
    expect(referenceHtml(parts)).toContain('<i>Cien años de soledad</i>')
  })

  it('artículo con volumen en cursiva, número, páginas y DOI', () => {
    const article = { type: 'article', authors: [person('Pérez', 'Ana'), person('Ruiz', 'Juan')], year: '2021', title: 'El aprendizaje en línea durante la pandemia', journal: 'Revista de Educación', volume: '45', issue: '2', pages: '112-130', doi: '10.1234/rde.2021.45' }
    expect(text(article, 'es')).toBe('Pérez, A. y Ruiz, J. (2021). El aprendizaje en línea durante la pandemia. Revista de Educación, 45(2), 112–130. https://doi.org/10.1234/rde.2021.45')
    const italics = buildReference(article, 'es').filter((p) => p.italic).map((p) => p.text)
    expect(italics).toEqual(['Revista de Educación', '45'])
  })

  it('capítulo de libro editado', () => {
    const chapter = { type: 'chapter', authors: [person('Soto', 'Lucía')], year: '2019', chapterTitle: 'La memoria de trabajo', editors: [person('Vega', 'Carlos')], bookTitle: 'Psicología cognitiva', pages: '45-67', publisher: 'Pirámide' }
    expect(text(chapter, 'es')).toBe('Soto, L. (2019). La memoria de trabajo. En C. Vega (Ed.), Psicología cognitiva (pp. 45–67). Pirámide.')
  })

  it('página web con fecha completa; sin repetir el sitio si es el autor', () => {
    const web = { type: 'web', authors: [{ type: 'group', name: 'Organización Mundial de la Salud' }], year: '2023', month: 10, day: 12, title: 'Salud mental en el trabajo', site: 'Organización Mundial de la Salud', url: 'https://www.who.int/es/news' }
    expect(text(web, 'es')).toBe('Organización Mundial de la Salud. (2023, 12 de octubre). Salud mental en el trabajo. https://www.who.int/es/news')
  })

  it('sin autor el título va primero; sin fecha, s.f.; títulos con interrogación', () => {
    const web = { type: 'web', authors: [], title: '¿Qué es la fotosíntesis?', site: 'Ciencia Fácil', url: 'https://ciencia.example/foto' }
    expect(text(web, 'es')).toBe('¿Qué es la fotosíntesis? (s.f.). Ciencia Fácil. https://ciencia.example/foto')
  })
})

describe('citas en el texto', () => {
  const flat = (c) => ({ p: referenceText(c.parenthetical), n: referenceText(c.narrative) })
  it('uno, dos y tres o más autores', () => {
    const a = person('García', 'A')
    const b = person('López', 'L')
    const c = person('Pérez', 'M')
    expect(flat(buildInTextCitation({ authors: [a], year: '2020' }, 'es'))).toEqual({ p: '(García, 2020)', n: 'García (2020)' })
    expect(flat(buildInTextCitation({ authors: [a, b], year: '2020' }, 'es')).p).toBe('(García y López, 2020)')
    expect(flat(buildInTextCitation({ authors: [a, b], year: '2020' }, 'en')).p).toBe('(García & López, 2020)')
    expect(flat(buildInTextCitation({ authors: [a, b, c], year: '' }, 'es')).p).toBe('(García et al., s.f.)')
  })
})

describe('utilidades', () => {
  it('ordena alfabéticamente ignorando tildes', () => {
    const items = ['Zapata', 'Álvarez', 'Benítez'].map((last) => ({ parts: [{ text: `${last}, A. (2020).`, italic: false }] }))
    expect(sortReferences(items).map((i) => i.parts[0].text.split(',')[0])).toEqual(['Álvarez', 'Benítez', 'Zapata'])
  })

  it('avisa de los datos que faltan', () => {
    expect(missingFields({ type: 'article', title: '', journal: '', doi: 'abc', year: '20' })).toEqual(['el título', 'el nombre de la revista', 'un DOI válido (empieza por 10.)', 'un año de 4 cifras'])
    expect(missingFields({ type: 'book', title: 'X', year: '2020' })).toEqual([])
  })
})
