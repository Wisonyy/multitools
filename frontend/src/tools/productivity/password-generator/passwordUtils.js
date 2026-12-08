/**
 * Generador de contraseñas criptográficamente seguro.
 * Usa crypto.getRandomValues (el generador seguro del navegador),
 * nunca Math.random, que es predecible.
 */
export const CHARSETS = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?/~',
}
export const AMBIGUOUS = 'Il1O0o|`\'"'
export const LIMITS = { minLength: 4, maxLength: 128, maxCount: 10 }

/**
 * Entero aleatorio uniforme en [0, max).
 * "Muestreo por rechazo": descarta los valores que provocarían sesgo,
 * para que todos los caracteres tengan exactamente la misma probabilidad.
 */
export function secureRandomInt(max) {
  if (!Number.isInteger(max) || max < 1 || max > 2 ** 32) throw new Error('Rango no válido')
  const limit = Math.floor(2 ** 32 / max) * max
  const buffer = new Uint32Array(1)
  let value
  do {
    crypto.getRandomValues(buffer)
    value = buffer[0]
  } while (value >= limit)
  return value % max
}

/** Devuelve los grupos de caracteres activos (sin ambiguos si se pide). */
export function buildCharsets({ upper, lower, numbers, symbols, excludeAmbiguous }) {
  const selected = Object.entries({ upper, lower, numbers, symbols })
    .filter(([, on]) => on)
    .map(([key]) => CHARSETS[key])
  return selected
    .map((set) => (excludeAmbiguous ? [...set].filter((c) => !AMBIGUOUS.includes(c)).join('') : set))
    .filter((set) => set.length > 0)
}

/** Valida las opciones. Devuelve un mensaje de error o null. */
export function validateOptions(options) {
  const { length } = options
  if (!Number.isInteger(length) || length < LIMITS.minLength || length > LIMITS.maxLength) {
    return `La longitud debe estar entre ${LIMITS.minLength} y ${LIMITS.maxLength} caracteres.`
  }
  const sets = buildCharsets(options)
  if (sets.length === 0) return 'Elige al menos un tipo de carácter.'
  if (sets.length > length) return 'La longitud es menor que el número de tipos de carácter elegidos.'
  return null
}

/**
 * Genera una contraseña que contiene al menos un carácter de cada
 * grupo elegido; el resto se elige del conjunto completo y al final
 * se mezcla todo (Fisher–Yates) para que no haya posiciones predecibles.
 */
export function generatePassword(options) {
  const error = validateOptions(options)
  if (error) throw new Error(error)

  const sets = buildCharsets(options)
  const pool = sets.join('')
  const chars = sets.map((set) => set[secureRandomInt(set.length)])
  while (chars.length < options.length) chars.push(pool[secureRandomInt(pool.length)])

  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

/**
 * Entropía aproximada en bits: longitud × log2(tamaño del conjunto).
 * Cuantos más bits, más difícil de adivinar por fuerza bruta.
 */
export function estimateEntropy(options) {
  const poolSize = buildCharsets(options).join('').length
  return poolSize > 0 ? Math.round(options.length * Math.log2(poolSize)) : 0
}

export function strengthLabel(bits) {
  if (bits < 40) return { label: 'Débil', level: 1 }
  if (bits < 60) return { label: 'Aceptable', level: 2 }
  if (bits < 80) return { label: 'Fuerte', level: 3 }
  return { label: 'Muy fuerte', level: 4 }
}
