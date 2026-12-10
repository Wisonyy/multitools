import { describe, it, expect } from 'vitest'
import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib'
import { extractText, itemsToText } from './pdfText.js'

const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')

async function open(bytes) {
  const task = pdfjs.getDocument({ data: bytes })
  return { task, doc: await task.promise }
}

describe('itemsToText', () => {
  it('respeta los saltos de línea y junta los acentos sueltos', () => {
    const items = [{ str: 'Hola ', hasEOL: false }, { str: 'mundo  ', hasEOL: true }, { type: 'beginMarkedContent' }, { str: 'Canción', hasEOL: false }]
    expect(itemsToText(items)).toBe('Hola mundo\nCanción')
  })
})

describe('extractText', () => {
  it('saca el texto de cada página', async () => {
    const pdf = await PDFDocument.create()
    const font = await pdf.embedFont(StandardFonts.Helvetica)
    pdf.addPage([400, 400]).drawText('Factura número 15\nTotal: 120 €', { x: 40, y: 300, size: 14, font, lineHeight: 18 })
    pdf.addPage([400, 400]).drawText('Segunda página', { x: 40, y: 300, size: 14, font })
    const { task, doc } = await open(await pdf.save())
    const result = await extractText(doc)
    await task.destroy()
    expect(result.pages[0]).toBe('Factura número 15\nTotal: 120 €')
    expect(result.pages[1]).toBe('Segunda página')
    expect(result.text).toContain('--- Página 2 ---\nSegunda página')
    expect(result.chars).toBeGreaterThan(20)
  })

  it('un PDF sin texto (como un escaneo) devuelve 0 caracteres', async () => {
    const pdf = await PDFDocument.create()
    pdf.addPage([400, 400])
    const { task, doc } = await open(await pdf.save())
    const result = await extractText(doc)
    await task.destroy()
    expect(result.chars).toBe(0)
  })
})
