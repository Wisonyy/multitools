/**
 * Reconstruir la estructura de un documento (líneas → párrafos → títulos) a partir de
 * trozos de texto con su posición. Un PDF no guarda «párrafos», solo letras colocadas en
 * la página, así que lo deducimos por la distancia entre líneas, el tamaño y la sangría.
 *
 * Todas las medidas están en puntos y con el origen ARRIBA a la izquierda (como se ve la página).
 *
 * Modelo de documento resultante:
 *   { pages: [{ number: número de página en el PDF, ocr: boolean, blocks: Block[] }] }
 *   Block = { type: 'paragraph', text, size, bold, level (0 normal, 1–3 título), top }
 *         | { type: 'image', png: Uint8Array, width, height, top }   (width/height en puntos)
 */

/**
 * Agrupa trozos de texto en líneas.
 * @param {{ str: string, x: number, y: number, width: number, size: number, bold?: boolean, hasEOL?: boolean }[]} items
 *   y = línea base del texto.
 */
export function buildLines(items) {
  const lines = []
  let line = null
  let breakNext = false
  for (const item of items) {
    if (!item.str) {
      if (item.hasEOL) breakNext = true
      continue
    }
    const sameRow = line && Math.abs(item.y - line.baseline) < Math.max(item.size, line.size) * 0.5
    if (!line || breakNext || !sameRow) {
      line = { text: '', x: item.x, end: item.x, baseline: item.y, size: item.size, boldChars: 0, chars: 0 }
      lines.push(line)
    } else if (item.x - line.end > item.size * 0.15 && !line.text.endsWith(' ') && !item.str.startsWith(' ')) {
      line.text += ' ' // hueco visible entre dos trozos: era un espacio
    }
    line.text += item.str
    line.x = Math.min(line.x, item.x)
    line.end = Math.max(line.end, item.x + item.width)
    line.size = Math.max(line.size, item.size)
    const visible = item.str.replace(/\s/g, '').length
    line.chars += visible
    if (item.bold) line.boldChars += visible
    breakNext = Boolean(item.hasEOL)
  }
  return lines
    .map(({ text, x, end, baseline, size, boldChars, chars }) => ({
      text: text.replace(/\s+/g, ' ').trim(),
      x,
      width: end - x,
      top: baseline - size * 0.8,
      bottom: baseline + size * 0.2,
      size,
      bold: chars > 0 && boldChars / chars > 0.6,
    }))
    .filter((l) => l.text)
}

const endsSentence = (text) => /[.!?:;»”")]$/.test(text)

/** Une líneas consecutivas en párrafos. */
export function buildParagraphs(lines) {
  const paragraphs = []
  let current = null
  let prev = null
  for (const line of lines) {
    let start = !current
    if (current && prev) {
      const sizeChange = Math.abs(line.size - prev.size) > Math.max(line.size, prev.size) * 0.15
      const gap = line.top - prev.bottom
      const bigGap = gap > Math.max(line.size, prev.size) * 0.75 || gap < -prev.size * 2 // salto grande o columna nueva
      const boldChange = line.bold !== prev.bold
      const indented = line.x > prev.x + line.size * 1.2 // sangría de primera línea
      const shortEnd = prev.width < current.maxWidth * 0.75 && endsSentence(prev.text) // la anterior acabó antes del margen
      start = sizeChange || bigGap || boldChange || indented || shortEnd
    }
    if (start) {
      current = { text: line.text, size: line.size, bold: line.bold, top: line.top, maxWidth: line.width }
      paragraphs.push(current)
    } else {
      // Palabra cortada con guion al final de la línea: «docu- mento» → «documento»
      if (/[a-záéíóúñü]-$/i.test(current.text) && /^[a-záéíóúñü]/.test(line.text)) current.text = current.text.slice(0, -1) + line.text
      else current.text += ` ${line.text}`
      current.maxWidth = Math.max(current.maxWidth, line.width)
    }
    prev = line
  }
  return paragraphs.map(({ text, size, bold, top }) => ({ type: 'paragraph', text, size, bold, level: 0, top }))
}

/**
 * Marca como títulos (nivel 1–3) los párrafos cortos con letra claramente más grande
 * que el texto normal del documento.
 */
export function assignHeadings(model) {
  const paragraphs = model.pages.flatMap((p) => p.blocks.filter((b) => b.type === 'paragraph'))
  if (!paragraphs.length) return model
  // Tamaño del texto normal: el que más caracteres ocupa
  const weight = new Map()
  for (const p of paragraphs) {
    const key = Math.round(p.size * 2) / 2
    weight.set(key, (weight.get(key) ?? 0) + p.text.length)
  }
  const body = [...weight.entries()].sort((a, b) => b[1] - a[1])[0][0]
  const isHeading = (p) => p.size >= body * 1.18 && p.text.length <= 200
  const sizes = [...new Set(paragraphs.filter(isHeading).map((p) => Math.round(p.size * 2) / 2))].sort((a, b) => b - a)
  for (const p of paragraphs) {
    if (isHeading(p)) p.level = Math.min(3, sizes.indexOf(Math.round(p.size * 2) / 2) + 1)
  }
  return model
}

/** Texto plano del documento (para copiar o descargar como .txt). */
export function modelToText(model, { pageMarks = false } = {}) {
  return model.pages
    .map((page, i) => {
      const text = page.blocks
        .filter((b) => b.type === 'paragraph')
        .map((b) => b.text)
        .join('\n\n')
      return pageMarks && model.pages.length > 1 ? `--- Página ${page.number ?? i + 1} ---\n${text}` : text
    })
    .join('\n\n')
    .trim()
}

/** Cuenta los caracteres de texto (sin espacios) del documento. */
export const countChars = (model) =>
  model.pages.reduce((sum, p) => sum + p.blocks.reduce((s, b) => s + (b.type === 'paragraph' ? b.text.replace(/\s/g, '').length : 0), 0), 0)
