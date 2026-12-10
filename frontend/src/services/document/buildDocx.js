/**
 * Genera un archivo de Word (.docx) a partir del modelo de documento (ver layout.js),
 * con la librería «docx» (licencia MIT). Todo en el navegador.
 */
import { Document, HeadingLevel, ImageRun, Packer, PageBreak, Paragraph, TextRun } from 'docx'

const HEADINGS = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3 }
const MAX_WIDTH_PX = 600 // ancho útil de una página A4 con márgenes normales
const ptToPx = (pt) => (pt * 96) / 72

function imageParagraph(block) {
  let width = ptToPx(block.width)
  let height = ptToPx(block.height)
  if (width > MAX_WIDTH_PX) {
    height *= MAX_WIDTH_PX / width
    width = MAX_WIDTH_PX
  }
  return new Paragraph({
    children: [new ImageRun({ type: 'jpg', data: block.png, transformation: { width: Math.round(width), height: Math.round(height) } })],
    spacing: { after: 160 },
  })
}

/**
 * @param {{ pages: { blocks: object[] }[] }} model
 * @param {{ pageBreaks?: boolean, language?: string }} options
 *   pageBreaks: empezar cada página del PDF en una página nueva de Word
 * @returns {Promise<Uint8Array>}
 */
export async function buildDocx(model, { pageBreaks = true, language = 'es-ES' } = {}) {
  const children = []
  model.pages.forEach((page, index) => {
    if (index > 0 && pageBreaks && children.length) children.push(new Paragraph({ children: [new PageBreak()] }))
    for (const block of page.blocks) {
      if (block.type === 'image') children.push(imageParagraph(block))
      else if (block.level) children.push(new Paragraph({ heading: HEADINGS[block.level], children: [new TextRun(block.text)] }))
      else children.push(new Paragraph({ children: [new TextRun({ text: block.text, bold: block.bold })], spacing: { after: 160 } }))
    }
  })
  if (!children.length) children.push(new Paragraph(''))

  const doc = new Document({
    creator: 'MultiTools Online',
    styles: { default: { document: { run: { font: 'Calibri', size: 22, language: { value: language } } } } },
    sections: [{ children }],
  })
  return new Uint8Array(await Packer.toArrayBuffer(doc))
}
