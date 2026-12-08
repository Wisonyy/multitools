/**
 * Generación y validación de UUID (identificadores únicos universales).
 *  - v4: totalmente aleatorio (el más usado).
 *  - v7: empieza por la fecha/hora en milisegundos, así que se puede
 *        ordenar por fecha de creación (ideal para bases de datos).
 * Siempre con el generador criptográfico del navegador.
 */
export const MAX_COUNT = 1000

const toHex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
const hyphenate = (hex) => `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`

export function uuidV4() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40 // versión 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80 // variante RFC 9562
  return hyphenate(toHex(bytes))
}

export function uuidV7(timestamp = Date.now()) {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  // 48 bits de marca de tiempo (milisegundos desde 1970), big-endian
  let ts = BigInt(timestamp)
  for (let i = 5; i >= 0; i--) {
    bytes[i] = Number(ts & 0xffn)
    ts >>= 8n
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x70 // versión 7
  bytes[8] = (bytes[8] & 0x3f) | 0x80 // variante RFC 9562
  return hyphenate(toHex(bytes))
}

/**
 * Genera "count" UUID. En v7, si se generan varios en el mismo
 * milisegundo, se usa un milisegundo distinto para cada uno y así
 * la lista sale ordenada.
 */
export function generateUuids(version, count) {
  if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) {
    throw new Error(`La cantidad debe estar entre 1 y ${MAX_COUNT}.`)
  }
  const start = Date.now()
  return Array.from({ length: count }, (_, i) => (version === 7 ? uuidV7(start + i) : uuidV4()))
}

/** Aplica el formato elegido: mayúsculas, sin guiones y/o entre llaves. */
export function formatUuid(uuid, { uppercase = false, hyphens = true, braces = false } = {}) {
  let out = hyphens ? uuid : uuid.replace(/-/g, '')
  if (uppercase) out = out.toUpperCase()
  return braces ? `{${out}}` : out
}

/** Extrae la fecha de un UUID v7. */
export function uuidV7Date(uuid) {
  const hex = uuid.replace(/[^0-9a-f]/gi, '').slice(0, 12)
  return new Date(parseInt(hex, 16))
}

const PATTERN = /^\{?([0-9a-f]{8})-?([0-9a-f]{4})-?([0-9a-f]{4})-?([0-9a-f]{4})-?([0-9a-f]{12})\}?$/i

/**
 * Comprueba si un texto es un UUID válido.
 * Devuelve { valid, version, normalized, message }.
 */
export function validateUuid(input) {
  const text = String(input ?? '').trim()
  if (!text) return { valid: false, message: 'Pega un UUID para comprobarlo.' }
  if (/^\{.*[^}]$|^[^{].*\}$/.test(text)) return { valid: false, message: 'Las llaves { } no están equilibradas.' }
  const m = text.match(PATTERN)
  if (!m) return { valid: false, message: 'No tiene el formato de un UUID (32 caracteres hexadecimales, normalmente con guiones 8-4-4-4-12).' }

  const normalized = m.slice(1).join('-').toLowerCase()
  if (normalized === '00000000-0000-0000-0000-000000000000') return { valid: true, version: 0, normalized, message: 'Es el UUID nulo (todo ceros).' }
  if (normalized === 'ffffffff-ffff-ffff-ffff-ffffffffffff') return { valid: true, version: 0, normalized, message: 'Es el UUID máximo (todo F).' }

  const version = parseInt(normalized[14], 16)
  const variantOk = /[89ab]/.test(normalized[19])
  if (!variantOk || version < 1 || version > 8) {
    return { valid: false, normalized, message: 'Tiene formato de UUID, pero su versión o variante no son estándar.' }
  }
  return { valid: true, version, normalized, message: `UUID válido, versión ${version}.` }
}
