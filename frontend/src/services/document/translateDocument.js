/**
 * Traducir un documento (ver layout.js) con la API de traducción de nuestro servidor.
 * Solo se envía el texto de los párrafos, nunca el PDF ni las imágenes.
 */
import { requestJson } from '../api.js'

// Límites del servidor (backend/app/translate.py), con margen
const MAX_BATCH_CHARS = 15000
const MAX_BATCH_TEXTS = 300
const MAX_TEXT_CHARS = 4500

/** Parte los párrafos demasiado largos por frases para no superar el límite por fragmento. */
export function splitLongText(text, max = MAX_TEXT_CHARS) {
  if (text.length <= max) return [text]
  const parts = []
  let current = ''
  for (const sentence of text.split(/(?<=[.!?…])\s+/)) {
    if (current && current.length + sentence.length + 1 > max) {
      parts.push(current)
      current = ''
    }
    // Una «frase» gigante sin puntos: la cortamos por espacios
    let rest = sentence
    while (rest.length > max) {
      const cut = rest.lastIndexOf(' ', max) > max / 2 ? rest.lastIndexOf(' ', max) : max
      parts.push(rest.slice(0, cut))
      rest = rest.slice(cut).trim()
    }
    current = current ? `${current} ${rest}` : rest
  }
  if (current) parts.push(current)
  return parts
}

/** Agrupa fragmentos en lotes que respetan los límites del servidor. */
export function makeBatches(texts, { maxChars = MAX_BATCH_CHARS, maxTexts = MAX_BATCH_TEXTS } = {}) {
  const batches = []
  let batch = []
  let chars = 0
  for (const text of texts) {
    if (batch.length && (chars + text.length > maxChars || batch.length >= maxTexts)) {
      batches.push(batch)
      batch = []
      chars = 0
    }
    batch.push(text)
    chars += text.length
  }
  if (batch.length) batches.push(batch)
  return batches
}

/**
 * Devuelve una copia del documento con los párrafos traducidos (las imágenes se conservan).
 * @param {(fraction: number) => void} [onProgress]
 */
export async function translateDocument(model, { source, target, onProgress, signal, request = requestJson }) {
  const paragraphs = model.pages.flatMap((p) => p.blocks.filter((b) => b.type === 'paragraph'))
  const pieces = paragraphs.map((p) => splitLongText(p.text))
  const flat = pieces.flat()
  const total = flat.reduce((s, t) => s + t.length, 0) || 1
  const translated = []
  let done = 0
  onProgress?.(0)
  for (const batch of makeBatches(flat)) {
    const { texts } = await request('/api/translate', { body: { source, target, texts: batch }, signal })
    translated.push(...texts)
    done += batch.reduce((s, t) => s + t.length, 0)
    onProgress?.(done / total)
  }

  let index = 0
  const byParagraph = new Map(paragraphs.map((p, i) => [p, pieces[i].map(() => translated[index++]).join(' ')]))
  return {
    ...model,
    pages: model.pages.map((page) => ({
      ...page,
      blocks: page.blocks.map((b) => (b.type === 'paragraph' ? { ...b, text: byParagraph.get(b) } : b)),
    })),
  }
}
