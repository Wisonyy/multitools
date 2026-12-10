/** Lista de referencias APA en Word: título centrado, sangría francesa y doble espacio. */
import { AlignmentType, Document, Packer, Paragraph, TextRun } from 'docx'

const HALF_INCH = 720 // en «twips» (1/20 de punto)

export async function referencesToDocx(items, { lang = 'es' } = {}) {
  const font = 'Times New Roman'
  const doc = new Document({
    creator: 'MultiTools Online',
    styles: { default: { document: { run: { font, size: 24, language: { value: lang === 'en' ? 'en-US' : 'es-ES' } } } } },
    sections: [
      {
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { line: 480, after: 0 },
            children: [new TextRun({ text: lang === 'en' ? 'References' : 'Referencias', bold: true })],
          }),
          ...items.map(
            (item) =>
              new Paragraph({
                indent: { left: HALF_INCH, hanging: HALF_INCH },
                spacing: { line: 480, after: 0 },
                children: item.parts.map((p) => new TextRun({ text: p.text, italics: p.italic })),
              }),
          ),
        ],
      },
    ],
  })
  return new Uint8Array(await Packer.toArrayBuffer(doc))
}
