/**
 * Estadísticas de un texto. Usa Intl.Segmenter (incluido en los navegadores
 * modernos) para separar palabras, frases y caracteres según las reglas del
 * idioma: maneja tildes, ñ, apóstrofos y emojis correctamente.
 */
export const MAX_LENGTH = 500000
const READING_WPM = 200 // palabras por minuto leyendo en silencio
const SPEAKING_WPM = 130 // palabras por minuto hablando

const wordSegmenter = new Intl.Segmenter('es', { granularity: 'word' })
const sentenceSegmenter = new Intl.Segmenter('es', { granularity: 'sentence' })
const graphemeSegmenter = new Intl.Segmenter('es', { granularity: 'grapheme' })

// Palabras muy comunes que no aportan como "palabras clave"
const STOPWORDS = new Set(
  ('a al algo algunas algunos ante antes como con contra cual cuando de del desde donde durante e el ella ellas ellos en entre era eran es esa esas ese eso esos esta estaba estas este esto estos fue fueron ha han hasta hay la las le les lo los mas me mi mis muy ni no nos o os otra otro para pero poco por porque que quien se sea ser si sin sino sobre son su sus tambien te tiene tienen todo todos tu tus un una unas uno unos y ya yo the of and to in is it that for on with as are this be').split(' '),
)

const normalize = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export function getWords(text) {
  return [...wordSegmenter.segment(text)].filter((s) => s.isWordLike).map((s) => s.segment)
}

/** Minutos -> texto legible: "menos de 1 min", "3 min", "1 h 5 min". */
export function formatMinutes(minutes) {
  if (minutes === 0) return '0 min'
  if (minutes < 1) return 'menos de 1 min'
  const total = Math.round(minutes)
  const h = Math.floor(total / 60)
  const m = total % 60
  return h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`
}

export function analyzeText(text) {
  const words = getWords(text)
  const characters = [...graphemeSegmenter.segment(text)].length
  const charactersNoSpaces = [...graphemeSegmenter.segment(text.replace(/\s/g, ''))].length
  const sentences = [...sentenceSegmenter.segment(text)].filter((s) => /[\p{L}\p{N}]/u.test(s.segment)).length
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim()).length
  const lines = text ? text.split('\n').length : 0

  // Frecuencia de palabras clave (sin palabras vacías ni números sueltos)
  const counts = new Map()
  for (const w of words) {
    const key = normalize(w)
    if (key.length < 3 || STOPWORDS.has(key) || /^\d+$/.test(key)) continue
    const entry = counts.get(key) || { word: w.toLowerCase(), count: 0 }
    entry.count++
    counts.set(key, entry)
  }
  const keywords = [...counts.values()]
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, 10)
    .map((k) => ({ ...k, density: words.length ? (k.count / words.length) * 100 : 0 }))

  const longest = words.reduce((a, w) => (w.length > a.length ? w : a), '')

  return {
    words: words.length,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    lines,
    readingTime: formatMinutes(words.length / READING_WPM),
    speakingTime: formatMinutes(words.length / SPEAKING_WPM),
    averageWordLength: words.length ? words.join('').length / words.length : 0,
    longestWord: longest,
    keywords,
  }
}
