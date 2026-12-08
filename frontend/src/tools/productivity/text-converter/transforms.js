/**
 * Transformaciones de texto. Cada una es una función pura (texto -> texto),
 * fácil de probar. Para añadir una nueva, basta con agregarla a la lista.
 */
const graphemes = new Intl.Segmenter('es', { granularity: 'grapheme' })
const upper = (s) => s.toLocaleUpperCase('es')
const lower = (s) => s.toLocaleLowerCase('es')

/** Quita tildes y diéresis pero conserva la ñ (canción -> cancion, España -> España). */
export function removeAccents(s) {
  return s
    .normalize('NFD')
    .replace(/([nN])̃/g, '$1') // protegemos la virgulilla de la ñ
    .replace(/[̀-ͯ]/g, '')
    .replace(//g, '̃')
    .normalize('NFC')
}

/** Separa en palabras "limpias" para slug y estilos de programación. */
function codeWords(s) {
  return removeAccents(s)
    .replace(/ñ/g, 'n')
    .replace(/Ñ/g, 'N')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2') // separa "miVariable" -> "mi Variable"
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase())
}

const capitalize = (w) => (w ? upper(w[0]) + w.slice(1) : w)

export const transforms = [
  { id: 'upper', label: 'MAYÚSCULAS', fn: upper },
  { id: 'lower', label: 'minúsculas', fn: lower },
  {
    id: 'sentence',
    label: 'Tipo oración',
    // Mayúscula al principio y después de . ! ? … (respetando ¿ ¡ y comillas)
    fn: (s) => lower(s).replace(/(^\s*|[.!?…]\s+|\n\s*)([¡¿"«'(]*)(\p{L})/gu, (_, a, b, c) => a + b + upper(c)),
  },
  {
    id: 'title',
    label: 'Tipo Título',
    fn: (s) => lower(s).replace(/(^|[\s\-("«'¡¿/])(\p{L})/gu, (_, a, c) => a + upper(c)),
  },
  {
    id: 'invert',
    label: 'iNVERTIR mAYÚSCULAS',
    fn: (s) => [...s].map((c) => (c === upper(c) ? lower(c) : upper(c))).join(''),
  },
  {
    id: 'alternate',
    label: 'aLtErNaDo',
    fn: (s) => {
      let i = 0
      return [...s].map((c) => (/\p{L}/u.test(c) ? (i++ % 2 ? upper(c) : lower(c)) : c)).join('')
    },
  },
  { id: 'accents', label: 'Quitar tildes', fn: removeAccents },
  {
    id: 'spaces',
    label: 'Quitar espacios extra',
    fn: (s) =>
      s
        .replace(/[ \t ]+/g, ' ')
        .split('\n')
        .map((l) => l.trim())
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim(),
  },
  { id: 'lines', label: 'Quitar saltos de línea', fn: (s) => s.replace(/\s*\n+\s*/g, ' ').trim() },
  { id: 'reverse', label: 'Texto al revés', fn: (s) => [...graphemes.segment(s)].map((g) => g.segment).reverse().join('') },
  { id: 'slug', label: 'slug-para-url', fn: (s) => codeWords(s).join('-') },
  {
    id: 'camel',
    label: 'camelCase',
    fn: (s) => codeWords(s).map((w, i) => (i === 0 ? w : capitalize(w))).join(''),
  },
  { id: 'snake', label: 'snake_case', fn: (s) => codeWords(s).join('_') },
]

export const getTransform = (id) => transforms.find((t) => t.id === id)
