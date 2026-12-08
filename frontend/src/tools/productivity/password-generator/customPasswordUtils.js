/**
 * Modo "Con tus palabras": crea contraseñas memorables a partir de palabras
 * que elige el usuario, añadiendo elementos aleatorios seguros.
 *
 * Importante: suponemos que un atacante podría conocer o adivinar las
 * palabras (p. ej. un nombre). Por eso la seguridad estimada solo cuenta
 * la parte aleatoria: mayúsculas, sustituciones, números, símbolos y orden.
 */
import { CHARSETS, secureRandomInt } from './passwordUtils.js'

export const CUSTOM_LIMITS = { maxWords: 5, minWordLength: 2, maxWordLength: 30, maxDigits: 8, maxSymbols: 6 }

// Sustituciones típicas de letras por números o símbolos
export const LEET = { a: ['4', '@'], e: ['3'], i: ['1', '!'], o: ['0'], s: ['5', '$'], t: ['7'] }
const SYMBOLS = CHARSETS.symbols

const coin = () => secureRandomInt(2) === 1

/**
 * Convierte el texto escrito en una lista de palabras limpias.
 * Quita tildes y caracteres especiales (José Ñandú -> Jose, Nandu)
 * para que la contraseña funcione en cualquier sitio web.
 */
export function parseWords(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[\s,;]+/)
    .map((w) => w.replace(/[^A-Za-z0-9]/g, ''))
    .filter(Boolean)
}

/** Devuelve { error, warnings } para las palabras dadas. */
export function validateWords(words) {
  const warnings = []
  if (words.length === 0) return { error: 'Escribe al menos una palabra.', warnings }
  if (words.length > CUSTOM_LIMITS.maxWords) {
    return { error: `Usa como máximo ${CUSTOM_LIMITS.maxWords} palabras.`, warnings }
  }
  const short = words.find((w) => w.length < CUSTOM_LIMITS.minWordLength)
  if (short) return { error: `«${short}» es demasiado corta: usa palabras de al menos ${CUSTOM_LIMITS.minWordLength} letras.`, warnings }
  const long = words.find((w) => w.length > CUSTOM_LIMITS.maxWordLength)
  if (long) return { error: `Cada palabra puede tener como máximo ${CUSTOM_LIMITS.maxWordLength} caracteres.`, warnings }

  if (words.some((w) => /^(19|20)\d{2}$/.test(w) || /^\d{4,8}$/.test(w))) {
    warnings.push('Parece que has escrito una fecha o un número personal. Son fáciles de adivinar: mejor evítalos.')
  }
  return { error: null, warnings }
}

/** Aplica mayúsculas y sustituciones aleatorias a una palabra. */
function transformWord(word, { randomCase, leet }) {
  return [...word.toLowerCase()]
    .map((c, index) => {
      if (leet && LEET[c] && coin()) return LEET[c][secureRandomInt(LEET[c].length)]
      if (!/[a-z]/.test(c)) return c
      if (randomCase) return coin() ? c.toUpperCase() : c
      return index === 0 ? c.toUpperCase() : c // sin azar: Primera en mayúscula
    })
    .join('')
}

/**
 * Genera una contraseña: palabras transformadas + un bloque de números
 * aleatorios + símbolos aleatorios, todo mezclado en orden aleatorio.
 */
export function generateCustomPassword(words, options) {
  const { digits = 0, symbols = 0 } = options
  const tokens = words.map((w) => transformWord(w, options))
  if (digits > 0) tokens.push(Array.from({ length: digits }, () => secureRandomInt(10)).join(''))
  for (let i = 0; i < symbols; i++) tokens.push(SYMBOLS[secureRandomInt(SYMBOLS.length)])

  for (let i = tokens.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1)
    ;[tokens[i], tokens[j]] = [tokens[j], tokens[i]]
  }
  return tokens.join('')
}

const log2Factorial = (n) => {
  let sum = 0
  for (let i = 2; i <= n; i++) sum += Math.log2(i)
  return sum
}

/**
 * Entropía (bits) SOLO de la parte aleatoria; las palabras cuentan 0.
 * Por letra: sustitución (50 %) + mayúscula/minúscula al azar.
 */
export function estimateCustomEntropy(words, { digits = 0, symbols = 0, randomCase, leet }) {
  let bits = 0
  for (const c of words.join('').toLowerCase()) {
    const alternatives = leet ? LEET[c]?.length : 0
    if (alternatives) bits += 1 + 0.5 * Math.log2(alternatives) + (randomCase ? 0.5 : 0)
    else if (randomCase && /[a-z]/.test(c)) bits += 1
  }
  bits += digits * Math.log2(10)
  bits += symbols * Math.log2(SYMBOLS.length)
  bits += log2Factorial(words.length + (digits > 0 ? 1 : 0) + symbols)
  return Math.round(bits)
}
