import { describe, it, expect } from 'vitest'
import { PDFDocument } from '@cantoo/pdf-lib'
import { editPdf, getPageCount, imagesToPdf, loadPdf, mergePdfs, readJpegOrientation, splitPdf } from './pdfOps.js'
import { chunkPages, describePages, parseRanges } from './pageRanges.js'

/** PDF de prueba con páginas de anchos distintos (100, 101, 102…) para reconocerlas. */
async function makePdf(pages) {
  const doc = await PDFDocument.create()
  for (let i = 0; i < pages; i++) doc.addPage([100 + i, 200])
  return doc.save()
}
const widths = async (bytes) => (await PDFDocument.load(bytes)).getPages().map((p) => p.getWidth())

const PNG_1x1 = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))

describe('rangos de páginas', () => {
  it('interpreta rangos, páginas sueltas y rangos abiertos', () => {
    expect(parseRanges('1-3, 5', 10).groups).toEqual([[0, 1, 2], [4]])
    expect(parseRanges('8-', 10).groups).toEqual([[7, 8, 9]])
    expect(parseRanges('-2', 10).groups).toEqual([[0, 1]])
  })
  it('da errores claros', () => {
    expect(parseRanges('', 5).error).toBeTruthy()
    expect(parseRanges('1-9', 5).error).toMatch(/5 páginas/)
    expect(parseRanges('4-2', 5).error).toMatch(/mayor/)
    expect(parseRanges('0', 5).error).toMatch(/empiezan en 1/)
    expect(parseRanges('a', 5).error).toBeTruthy()
  })
  it('bloques fijos y descripción', () => {
    expect(chunkPages(5, 2)).toEqual([[0, 1], [2, 3], [4]])
    expect(describePages([0, 1, 2, 4, 6, 7])).toBe('1-3, 5, 7-8')
  })
})

describe('operaciones PDF', () => {
  it('une en orden', async () => {
    const a = await makePdf(2)
    const b = await makePdf(1)
    const merged = await mergePdfs([{ bytes: a, name: 'a' }, { bytes: b, name: 'b' }])
    expect(await widths(merged)).toEqual([100, 101, 100])
  })

  it('exige al menos dos archivos para unir', async () => {
    await expect(mergePdfs([{ bytes: await makePdf(1), name: 'a' }])).rejects.toThrow(/al menos 2/)
  })

  it('divide por grupos', async () => {
    const parts = await splitPdf(await makePdf(5), [[0, 1], [4]])
    expect(parts).toHaveLength(2)
    expect(await widths(parts[0])).toEqual([100, 101])
    expect(await widths(parts[1])).toEqual([104])
  })

  it('reordena, elimina y gira páginas', async () => {
    const edited = await editPdf(await makePdf(3), [
      { index: 2, rotation: 90 },
      { index: 0, rotation: 0 },
    ])
    const doc = await PDFDocument.load(edited)
    expect(doc.getPages().map((p) => p.getWidth())).toEqual([102, 100])
    expect(doc.getPage(0).getRotation().angle).toBe(90)
    expect(doc.getPage(1).getRotation().angle).toBe(0)
  })

  it('rechaza archivos que no son PDF', async () => {
    await expect(loadPdf(new TextEncoder().encode('hola'), 'x')).rejects.toThrow(/dañado|válido/)
  })

  it('avisa si el PDF tiene contraseña', async () => {
    const doc = await PDFDocument.create()
    doc.addPage()
    doc.encrypt({ userPassword: 'abc', ownerPassword: 'xyz' })
    await expect(loadPdf(await doc.save(), 'X')).rejects.toThrow(/contraseña/)
  })

  it('cuenta páginas', async () => {
    expect(await getPageCount(await makePdf(4))).toBe(4)
  })
})

describe('imágenes a PDF', () => {
  it('una página por imagen, en A4 o al tamaño de la imagen', async () => {
    const a4 = await imagesToPdf([{ bytes: PNG_1x1, kind: 'png' }, { bytes: PNG_1x1, kind: 'png' }], { pageSize: 'a4' })
    const doc = await PDFDocument.load(a4)
    expect(doc.getPageCount()).toBe(2)
    expect(Math.round(doc.getPage(0).getWidth())).toBe(595)

    const fit = await PDFDocument.load(await imagesToPdf([{ bytes: PNG_1x1, kind: 'png' }], { pageSize: 'fit', margin: 'none' }))
    expect(fit.getPage(0).getWidth()).toBeCloseTo(0.75)
  })

  it('lee la orientación EXIF de un JPEG', () => {
    // SOI + APP1 "Exif" + TIFF (little endian) con una entrada 0x0112 = 6
    const bytes = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
      0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00,
      0x01, 0x00, 0x12, 0x01, 0x03, 0x00, 0x01, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00,
    ])
    expect(readJpegOrientation(bytes)).toBe(6)
    expect(readJpegOrientation(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2]))).toBe(1)
  })
})
