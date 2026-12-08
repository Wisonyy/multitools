/**
 * Lógica del cronómetro como funciones puras: reciben el estado y la hora
 * actual (now, en ms) y devuelven el estado nuevo. No usamos un contador
 * que suma cada segundo (se desajusta); guardamos marcas de tiempo.
 */
export const MAX_LAPS = 999

export const initialState = { status: 'idle', startedAt: null, accumulated: 0, laps: [] }

export function elapsed(state, now) {
  return state.accumulated + (state.status === 'running' ? now - state.startedAt : 0)
}

export function start(state, now) {
  if (state.status === 'running') return state
  return { ...state, status: 'running', startedAt: now }
}

export function pause(state, now) {
  if (state.status !== 'running') return state
  return { ...state, status: 'paused', startedAt: null, accumulated: elapsed(state, now) }
}

export function reset() {
  return initialState
}

export function lap(state, now) {
  if (state.status !== 'running' || state.laps.length >= MAX_LAPS) return state
  return { ...state, laps: [...state.laps, elapsed(state, now)] }
}

/**
 * Convierte la lista de tiempos totales en vueltas con su duración,
 * marcando la más rápida y la más lenta (si hay al menos 2).
 */
export function lapDetails(laps) {
  const items = laps.map((total, i) => ({ number: i + 1, total, time: total - (laps[i - 1] ?? 0) }))
  if (items.length >= 2) {
    const times = items.map((l) => l.time)
    const best = Math.min(...times)
    const worst = Math.max(...times)
    items.forEach((l) => {
      l.best = l.time === best
      l.worst = l.time === worst && best !== worst
    })
  }
  return items
}

const pad = (n, size = 2) => String(n).padStart(size, '0')

/** 83456 ms -> { main: '01:23', fraction: '45' } (centésimas). Con horas: '1:02:03'. */
export function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms))
  const cs = Math.floor((total % 1000) / 10)
  const s = Math.floor(total / 1000) % 60
  const m = Math.floor(total / 60000) % 60
  const h = Math.floor(total / 3600000)
  return { main: h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`, fraction: pad(cs) }
}

export const formatTimeText = (ms) => {
  const { main, fraction } = formatTime(ms)
  return `${main},${fraction}`
}
