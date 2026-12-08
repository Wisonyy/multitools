/**
 * Tipos de cambio desde Frankfurter (https://frankfurter.dev):
 * gratuito, sin clave, datos de referencia del Banco Central Europeo.
 * Se actualizan una vez al día (días laborables, ~16:00 CET).
 *
 * Pedimos los tipos con base EUR una sola vez y calculamos cualquier par
 * localmente. La respuesta se guarda en localStorage durante 6 horas
 * para no repetir peticiones y para funcionar si la API falla.
 */
const API_URL = 'https://api.frankfurter.dev/v1/latest?base=EUR'
const CACHE_KEY = 'mto:exchange-rates'
const CACHE_TTL_MS = 6 * 60 * 60 * 1000
const TIMEOUT_MS = 10000

/**
 * Valida y limpia la respuesta de la API. Nunca confiamos en datos externos
 * sin comprobarlos. Devuelve { base, date, rates } o lanza un Error.
 */
export function parseRatesResponse(data) {
  if (!data || typeof data !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(data.date) || typeof data.rates !== 'object') {
    throw new Error('Respuesta de tipos de cambio no válida.')
  }
  const base = /^[A-Z]{3}$/.test(data.base) ? data.base : 'EUR'
  const rates = { [base]: 1 }
  for (const [code, value] of Object.entries(data.rates)) {
    if (/^[A-Z]{3}$/.test(code) && Number.isFinite(value) && value > 0) rates[code] = value
  }
  if (Object.keys(rates).length < 2) throw new Error('No se recibieron tipos de cambio.')
  return { base, date: data.date, rates }
}

/** Convierte un importe usando tipos referidos a una misma base. */
export function convertCurrency(amount, from, to, rates) {
  if (!rates[from] || !rates[to]) throw new Error('Moneda no disponible.')
  return (amount * rates[to]) / rates[from]
}

function readCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY))
    return cached?.data ? { data: parseRatesResponse(cached.data), savedAt: cached.savedAt } : null
  } catch {
    return null
  }
}

function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ data, savedAt: Date.now() }))
  } catch {
    // Modo privado o almacenamiento lleno: seguimos sin caché
  }
}

/**
 * Obtiene los tipos de cambio.
 * Devuelve { base, date, rates, stale } — stale = true si la API falló y
 * usamos datos guardados anteriormente.
 */
export async function getExchangeRates({ force = false } = {}) {
  const cached = readCache()
  if (!force && cached && Date.now() - cached.savedAt < CACHE_TTL_MS) {
    return { ...cached.data, stale: false }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(API_URL, { signal: controller.signal })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const raw = await response.json()
    const data = parseRatesResponse(raw)
    writeCache(raw)
    return { ...data, stale: false }
  } catch (error) {
    if (cached) return { ...cached.data, stale: true }
    throw new Error(
      error.name === 'AbortError'
        ? 'El servicio de tipos de cambio tarda demasiado en responder.'
        : 'No se pudieron obtener los tipos de cambio. Revisa tu conexión a Internet.',
    )
  } finally {
    clearTimeout(timer)
  }
}
