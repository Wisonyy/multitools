/**
 * Copia los archivos del OCR (Tesseract) a public/ocr para servirlos desde nuestra web.
 * Así el navegador no los descarga de un CDN externo: nadie más ve qué páginas usan el OCR.
 * Se ejecuta solo antes de `npm run dev` y `npm run build`.
 */
import { copyFileSync, mkdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const modules = join(root, 'node_modules')
const target = join(root, 'public', 'ocr')

const files = [
  ['tesseract.js/dist/worker.min.js', 'worker.min.js'],
  // Solo las variantes LSTM (el motor moderno); el navegador elige una según lo que soporte
  ['tesseract.js-core/tesseract-core-lstm.wasm.js', 'tesseract-core-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js'],
  // Idiomas (modelos "best_int": precisos y ligeros)
  ['@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz', 'spa.traineddata.gz'],
  ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'eng.traineddata.gz'],
]

mkdirSync(target, { recursive: true })
for (const [from, to] of files) {
  const source = join(modules, from)
  const dest = join(target, to)
  let fresh = false
  try {
    fresh = statSync(dest).mtimeMs >= statSync(source).mtimeMs
  } catch {
    // no existe todavía
  }
  if (!fresh) copyFileSync(source, dest)
}
console.log('OCR: archivos listos en public/ocr')
