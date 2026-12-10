import { describe, it, expect } from 'vitest'
import { PDFDocument, degrees } from '@cantoo/pdf-lib'
import { addImages, addPageNumbers, addTextWatermark, toUserSpace, visualSize } from './pdfStamp.js'

// pdf.js (el mismo motor que dibuja las vistas previas) nos dice dónde se VE cada texto
const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')

const PNG_1x1 = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))

async function makePdf(rotations) {
  const doc = await PDFDocument.create()
  for (const r of rotations) doc.addPage([400, 600]).setRotation(degrees(r))
  return doc.save()
}

/** Textos de cada página con su posición VISUAL (origen arriba a la izquierda) y si se leen derechos. */
async function visibleTexts(bytes) {
  const task = pdfjs.getDocument({ data: bytes.slice() })
  const doc = await task.promise
  const pages = []
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n)
    const viewport = page.getViewport({ scale: 1 })
    const { items } = await page.getTextContent()
    pages.push({
      width: viewport.width,
      height: viewport.height,
      items: items.map((item) => {
        const [a, b, , , e, f] = item.transform
        const [x, y] = viewport.convertToViewportPoint(e, f)
        const [x2, y2] = viewport.convertToViewportPoint(e + a, f + b)
        return { str: item.str, x, y, upright: x2 - x > 0.5 && Math.abs(y2 - y) < 0.5 }
      }),
    })
  }
  await task.destroy()
  return pages
}

describe('coordenadas visuales', () => {
  const box = { x: 0, y: 0, width: 400, height: 600 }
  it('la esquina inferior izquierda visual corresponde a la esquina correcta', () => {
    expect(toUserSpace(0, box, 0, 0)).toEqual({ x: 0, y: 0 })
    expect(toUserSpace(90, box, 0, 0)).toEqual({ x: 400, y: 0 })
    expect(toUserSpace(180, box, 0, 0)).toEqual({ x: 400, y: 600 })
    expect(toUserSpace(270, box, 0, 0)).toEqual({ x: 0, y: 600 })
    expect(visualSize(90, box)).toEqual({ width: 600, height: 400 })
  })
})

describe('numerar páginas', () => {
  it('pone el número abajo en el centro y derecho, aunque la página esté girada', async () => {
    const result = await addPageNumbers(await makePdf([0, 90, 180, 270]), { format: 'pagina-de-total' })
    const pages = await visibleTexts(result)
    pages.forEach((p, i) => {
      const [item] = p.items
      expect(item.str).toBe(`Página ${i + 1} de 4`)
      expect(item.upright).toBe(true)
      expect(item.y).toBeGreaterThan(p.height * 0.85) // abajo (pdf.js mide desde arriba)
      expect(Math.abs(item.x + 40 - p.width / 2)).toBeLessThan(40) // más o menos centrado
    })
  })

  it('respeta número inicial, posición y páginas elegidas', async () => {
    const result = await addPageNumbers(await makePdf([0, 0, 0]), { start: 5, position: 'top-right', pages: [1, 2] })
    const pages = await visibleTexts(result)
    expect(pages[0].items).toHaveLength(0)
    expect(pages[1].items[0].str).toBe('5')
    expect(pages[2].items[0].str).toBe('6')
    expect(pages[1].items[0].y).toBeLessThan(60)
    expect(pages[1].items[0].x).toBeGreaterThan(300)
  })
})

describe('marca de agua', () => {
  it('se dibuja centrada en todas las páginas', async () => {
    const result = await addTextWatermark(await makePdf([0, 90]), { text: 'CONFIDENCIAL', angle: 0 })
    const pages = await visibleTexts(result)
    for (const p of pages) {
      expect(p.items[0].str).toBe('CONFIDENCIAL')
      expect(p.items[0].upright).toBe(true)
      expect(Math.abs(p.items[0].y - p.height / 2)).toBeLessThan(40)
    }
  })

  it('en mosaico repite el texto muchas veces', async () => {
    const result = await addTextWatermark(await makePdf([0]), { text: 'COPIA', layout: 'mosaic', size: 30 })
    const [page] = await visibleTexts(result)
    expect(page.items.length).toBeGreaterThan(8)
  })

  it('admite tildes y ñ pero avisa de caracteres imposibles', async () => {
    await expect(addTextWatermark(await makePdf([0]), { text: 'Año señal €' })).resolves.toBeInstanceOf(Uint8Array)
    await expect(addTextWatermark(await makePdf([0]), { text: 'Hola 😀' })).rejects.toThrow(/no se pueden usar/)
    await expect(addTextWatermark(await makePdf([0]), { text: '   ' })).rejects.toThrow(/Escribe/)
  })
})

describe('imagen (firma)', () => {
  /** Posición visual (desde arriba a la izquierda) donde pdf.js dibuja la imagen de cada página. */
  async function imageBoxes(bytes) {
    const task = pdfjs.getDocument({ data: bytes.slice() })
    const doc = await task.promise
    const boxes = []
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      const viewport = page.getViewport({ scale: 1 })
      const ops = await page.getOperatorList()
      const found = []
      let matrix = [1, 0, 0, 1, 0, 0]
      const stack = []
      const mul = (m, t) => [m[0] * t[0] + m[2] * t[1], m[1] * t[0] + m[3] * t[1], m[0] * t[2] + m[2] * t[3], m[1] * t[2] + m[3] * t[3], m[0] * t[4] + m[2] * t[5] + m[4], m[1] * t[4] + m[3] * t[5] + m[5]]
      ops.fnArray.forEach((fn, i) => {
        if (fn === pdfjs.OPS.save) stack.push(matrix)
        else if (fn === pdfjs.OPS.restore) matrix = stack.pop()
        else if (fn === pdfjs.OPS.transform) matrix = mul(matrix, ops.argsArray[i])
        else if (fn === pdfjs.OPS.paintImageXObject) {
          const corners = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => viewport.convertToViewportPoint(matrix[0] * u + matrix[2] * v + matrix[4], matrix[1] * u + matrix[3] * v + matrix[5]))
          const xs = corners.map((c) => c[0])
          const ys = corners.map((c) => c[1])
          found.push({ left: Math.min(...xs) / viewport.width, top: Math.min(...ys) / viewport.height, width: (Math.max(...xs) - Math.min(...xs)) / viewport.width, height: (Math.max(...ys) - Math.min(...ys)) / viewport.height })
        }
      })
      boxes.push(found)
    }
    await task.destroy()
    return boxes
  }

  it('queda donde se colocó en la vista previa, también en páginas giradas', async () => {
    const place = { left: 0.5, top: 0.7, width: 0.3, height: 0.1 }
    const result = await addImages(await makePdf([0, 90, 180, 270]), PNG_1x1, [0, 1, 2, 3].map((page) => ({ page, ...place })))
    const boxes = await imageBoxes(result)
    for (const [box] of boxes) {
      for (const key of Object.keys(place)) expect(box[key]).toBeCloseTo(place[key], 3)
    }
  })

  it('solo en las páginas elegidas y avisa de páginas inexistentes', async () => {
    const result = await addImages(await makePdf([0, 0]), PNG_1x1, [{ page: 1, left: 0, top: 0, width: 0.2, height: 0.1 }])
    const boxes = await imageBoxes(result)
    expect(boxes[0]).toHaveLength(0)
    expect(boxes[1]).toHaveLength(1)
    await expect(addImages(await makePdf([0]), PNG_1x1, [{ page: 3, left: 0, top: 0, width: 0.1, height: 0.1 }])).rejects.toThrow(/no existe/)
    await expect(addImages(await makePdf([0]), PNG_1x1, [])).rejects.toThrow(/al menos/)
  })
})
