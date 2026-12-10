import { describe, it, expect } from 'vitest'
import { assignHeadings, buildLines, buildParagraphs, modelToText } from './layout.js'

/** Crea un trozo de texto como lo daría pdf.js (anchura aproximada: 0,5 × tamaño por letra). */
const item = (str, x, y, size = 12, extra = {}) => ({ str, x, y, size, width: str.length * size * 0.5, ...extra })

describe('buildLines', () => {
  it('junta trozos de la misma fila y separa filas distintas', () => {
    const lines = buildLines([item('Hola', 50, 100), item('mundo', 80, 100), item('Otra línea', 50, 116)])
    expect(lines.map((l) => l.text)).toEqual(['Hola mundo', 'Otra línea'])
  })

  it('respeta los saltos de línea de pdf.js y detecta negritas', () => {
    const lines = buildLines([item('Título', 50, 100, 12, { bold: true, hasEOL: true }), item('', 0, 0, 12, { hasEOL: true }), item('texto', 50, 100.5)])
    expect(lines).toHaveLength(2)
    expect(lines[0].bold).toBe(true)
    expect(lines[1].bold).toBe(false)
  })
})

describe('buildParagraphs', () => {
  const textLines = (rows) => buildLines(rows.map(([str, x, y, size]) => item(str, x, y, size)))

  it('une las líneas de un párrafo y corta en los saltos grandes', () => {
    const paragraphs = buildParagraphs(
      textLines([
        ['Primera línea de un párrafo bastante largo que', 50, 100],
        ['sigue en la segunda línea.', 50, 114],
        ['Otro párrafo tras un espacio.', 50, 150],
      ]),
    )
    expect(paragraphs.map((p) => p.text)).toEqual(['Primera línea de un párrafo bastante largo que sigue en la segunda línea.', 'Otro párrafo tras un espacio.'])
  })

  it('reconstruye palabras cortadas con guion', () => {
    const [p] = buildParagraphs(textLines([['Este es un docu-', 50, 100], ['mento importante.', 50, 114]]))
    expect(p.text).toBe('Este es un documento importante.')
  })

  it('separa por sangría, por cambio de tamaño y cuando la línea anterior acaba antes', () => {
    const paragraphs = buildParagraphs(
      textLines([
        ['Un título', 50, 80, 20],
        ['Texto normal que ocupa todo el ancho de la columna', 50, 110],
        ['y termina aquí.', 50, 124],
        ['Nuevo párrafo que empieza justo debajo del anterior', 50, 138],
        ['     Párrafo con sangría', 80, 152],
      ]),
    )
    expect(paragraphs.map((p) => p.text)).toEqual([
      'Un título',
      'Texto normal que ocupa todo el ancho de la columna y termina aquí.',
      'Nuevo párrafo que empieza justo debajo del anterior',
      'Párrafo con sangría',
    ])
  })
})

describe('assignHeadings y texto', () => {
  it('los párrafos con letra más grande se convierten en títulos por nivel', () => {
    const para = (text, size) => ({ type: 'paragraph', text, size, bold: false, level: 0, top: 0 })
    const model = {
      pages: [
        { blocks: [para('Informe', 24), para('Introducción', 16), para('Mucho texto normal '.repeat(20), 11)] },
        { blocks: [para('Conclusiones', 16), para('Más texto normal '.repeat(10), 11)] },
      ],
    }
    assignHeadings(model)
    expect(model.pages[0].blocks.map((b) => b.level)).toEqual([1, 2, 0])
    expect(model.pages[1].blocks[0].level).toBe(2)
    expect(modelToText(model, { pageMarks: true })).toMatch(/^--- Página 1 ---\nInforme\n\nIntroducción/)
  })
})
