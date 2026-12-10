import { describe, it, expect } from 'vitest'
import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib'
import { unzipSync, strFromU8 } from 'fflate'
import { extractDocument } from './pdfToDocument.js'
import { buildDocx } from './buildDocx.js'
import { modelToText } from './layout.js'

const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')

async function samplePdf() {
  const pdf = await PDFDocument.create()
  const regular = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const page = pdf.addPage([595, 842])
  page.drawText('Informe trimestral', { x: 60, y: 760, size: 24, font: bold })
  const body = [
    'Este trimestre las ventas crecieron de forma notable en todas',
    'las regiones, sobre todo en el norte del país.',
  ]
  body.forEach((line, i) => page.drawText(line, { x: 60, y: 700 - i * 15, size: 12, font: regular }))
  page.drawText('Conclusión importante', { x: 60, y: 620, size: 12, font: bold })
  page.drawText('Seguiremos invirtiendo en el próximo año.', { x: 60, y: 600, size: 12, font: regular })
  pdf.addPage([595, 842]) // página sin texto, como un escaneo
  return pdf.save()
}

describe('extractDocument', () => {
  it('reconstruye títulos, párrafos y negritas, y detecta páginas sin texto', async () => {
    const task = pdfjs.getDocument({ data: await samplePdf() })
    const doc = await task.promise
    const ocrCalls = []
    const model = await extractDocument(doc, {
      images: false,
      recognizePage: async (n) => {
        ocrCalls.push(n)
        return [{ type: 'paragraph', text: 'Texto reconocido', size: 12, bold: false, level: 0, top: 100 }]
      },
    })
    await task.destroy()

    const [first, second] = model.pages
    expect(first.blocks.map((b) => [b.text, b.level, b.bold])).toEqual([
      ['Informe trimestral', 1, true],
      ['Este trimestre las ventas crecieron de forma notable en todas las regiones, sobre todo en el norte del país.', 0, false],
      ['Conclusión importante', 0, true],
      ['Seguiremos invirtiendo en el próximo año.', 0, false],
    ])
    expect(ocrCalls).toEqual([2])
    expect(second.ocr).toBe(true)
    expect(model.ocrPages).toBe(1)
    expect(modelToText(model)).toContain('Texto reconocido')
  })

  it('sin OCR, la página escaneada queda vacía y se cuenta', async () => {
    const task = pdfjs.getDocument({ data: await samplePdf() })
    const model = await extractDocument(await task.promise, { images: false })
    await task.destroy()
    expect(model.scannedPages).toBe(1)
    expect(model.pages[1].blocks).toHaveLength(0)
  })
})

describe('buildDocx', () => {
  it('crea un Word válido con títulos, negritas y salto de página', async () => {
    const model = {
      pages: [
        { blocks: [{ type: 'paragraph', text: 'Título', level: 1, bold: false }, { type: 'paragraph', text: 'Hola & adiós', level: 0, bold: true }] },
        { blocks: [{ type: 'paragraph', text: 'Página dos', level: 0, bold: false }] },
      ],
    }
    const files = unzipSync(await buildDocx(model))
    const xml = strFromU8(files['word/document.xml'])
    expect(xml).toMatch(/w:pStyle w:val="Heading1"/)
    expect(xml).toContain('Hola &amp; adiós')
    expect(xml).toMatch(/<w:b\/>|<w:b /)
    expect(xml).toMatch(/w:br w:type="page"/)
  })
})

describe('extractDocument con páginas elegidas', () => {
  it('procesa solo esas páginas y recuerda su número real', async () => {
    const task = pdfjs.getDocument({ data: await samplePdf() })
    const doc = await task.promise
    const progress = []
    const model = await extractDocument(doc, { images: false, pages: [1], onProgress: (p) => progress.push(p), recognizePage: async () => [{ type: 'paragraph', text: 'Escaneo', size: 12, bold: false, level: 0, top: 0 }] })
    await task.destroy()
    expect(model.pages).toHaveLength(1)
    expect(model.pages[0].number).toBe(2)
    expect(progress.every((p) => p.pageCount === 1 && p.page === 1)).toBe(true)
    expect(modelToText({ pages: [...model.pages, { number: 5, blocks: [{ type: 'paragraph', text: 'x' }] }] }, { pageMarks: true })).toMatch(/^--- Página 2 ---\nEscaneo\n\n--- Página 5 ---/)
  })
})
