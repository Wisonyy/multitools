/**
 * Extraer el texto de un PDF con pdf.js. Solo funciona si el PDF tiene texto real:
 * un documento escaneado es una foto y no tiene texto que extraer (haría falta OCR).
 */

/** Une los fragmentos de texto de una página respetando los saltos de línea. */
export function itemsToText(items) {
  let text = ''
  for (const item of items) {
    if (typeof item.str !== 'string') continue // marcadores de contenido, no son texto
    text += item.str
    if (item.hasEOL) text += '\n'
  }
  return text
    .normalize('NFC') // algunas fuentes guardan «á» como «a» + tilde suelta
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/**
 * Extrae el texto de todas las páginas de un documento ya abierto con pdf.js.
 * @returns {Promise<{ pages: string[], text: string, chars: number }>}
 */
export async function extractText(doc, { onProgress } = {}) {
  const pages = []
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n)
    const content = await page.getTextContent()
    pages.push(itemsToText(content.items))
    page.cleanup()
    onProgress?.(n / doc.numPages)
  }
  const text = pages.map((t, i) => (doc.numPages > 1 ? `--- Página ${i + 1} ---\n${t}` : t)).join('\n\n')
  return { pages, text, chars: pages.reduce((sum, t) => sum + t.replace(/\s/g, '').length, 0) }
}
