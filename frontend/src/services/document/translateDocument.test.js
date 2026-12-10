import { describe, it, expect } from 'vitest'
import { makeBatches, splitLongText, translateDocument } from './translateDocument.js'

describe('lotes y fragmentos', () => {
  it('parte los párrafos largos sin superar el límite', () => {
    const text = 'Una frase corta. '.repeat(600).trim()
    const parts = splitLongText(text, 1000)
    expect(parts.every((p) => p.length <= 1000)).toBe(true)
    expect(parts.join(' ')).toBe(text)
  })

  it('agrupa por caracteres y por cantidad', () => {
    expect(makeBatches(['aaaa', 'bbbb', 'cc'], { maxChars: 8, maxTexts: 10 })).toEqual([['aaaa', 'bbbb'], ['cc']])
    expect(makeBatches(['a', 'b', 'c'], { maxChars: 100, maxTexts: 2 })).toEqual([['a', 'b'], ['c']])
  })
})

describe('translateDocument', () => {
  it('traduce solo los párrafos, conserva imágenes y orden', async () => {
    const image = { type: 'image', png: new Uint8Array([1]), width: 10, height: 10, top: 50 }
    const model = {
      pages: [
        { blocks: [{ type: 'paragraph', text: 'Hola', level: 1 }, image] },
        { blocks: [{ type: 'paragraph', text: 'Adiós', level: 0 }] },
      ],
    }
    const calls = []
    const request = async (path, { body }) => {
      calls.push(body)
      return { texts: body.texts.map((t) => `[${body.target}] ${t}`) }
    }
    const progress = []
    const result = await translateDocument(model, { source: 'es', target: 'en', request, onProgress: (p) => progress.push(p) })
    expect(calls).toEqual([{ source: 'es', target: 'en', texts: ['Hola', 'Adiós'] }])
    expect(result.pages[0].blocks[0]).toMatchObject({ text: '[en] Hola', level: 1 })
    expect(result.pages[0].blocks[1]).toBe(image)
    expect(result.pages[1].blocks[0].text).toBe('[en] Adiós')
    expect(model.pages[0].blocks[0].text).toBe('Hola') // el original no cambia
    expect(progress.at(-1)).toBe(1)
  })
})
