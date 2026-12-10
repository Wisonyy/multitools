/**
 * Cuentas (Iniciar sesión con Google) y archivos guardados en el servidor.
 * La sesión va en una cookie HttpOnly que el navegador envía solo a /api.
 */
import { ApiError, messageForStatus } from './api.js'
import { BACKEND_ENABLED } from '../data/tools.js'

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

async function call(path, { method = 'GET', body, form } = {}) {
  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      credentials: 'include',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    })
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Comprueba tu conexión o inténtalo más tarde.')
  }
  let data = null
  try {
    data = await response.json()
  } catch {
    // sin cuerpo JSON
  }
  if (!response.ok) {
    const detail = typeof data?.detail === 'string' ? data.detail : ''
    throw new ApiError(messageForStatus(response.status, detail), response.status)
  }
  return data
}

/** { enabled, googleClientId, user } — si el servidor no responde, las cuentas se consideran desactivadas. */
export async function getSession() {
  if (!BACKEND_ENABLED) return { enabled: false, googleClientId: null, user: null } // web publicada sin servidor
  try {
    return await call('/api/auth/me')
  } catch {
    return { enabled: false, googleClientId: null, user: null }
  }
}

export const loginWithGoogle = (credential) => call('/api/auth/google', { method: 'POST', body: { credential } })
export const logout = () => call('/api/auth/logout', { method: 'POST' })
export const deleteAccount = () => call('/api/auth/account', { method: 'DELETE' })

export const listFiles = () => call('/api/files')
export const deleteFile = (id) => call(`/api/files/${encodeURIComponent(id)}`, { method: 'DELETE' })
export const fileUrl = (id) => `${API_URL}/api/files/${encodeURIComponent(id)}`

/** Sube un resultado a la cuenta del usuario. */
export function saveFile({ name, data, mime, tool }) {
  const form = new FormData()
  form.append('file', data instanceof Blob ? data : new Blob([data], { type: mime }), name)
  if (tool) form.append('tool', tool)
  return call('/api/files', { method: 'POST', form })
}

/** Tiempo hasta que se borra: «en 5 días», «en 1 día», «en 3 horas», «en menos de una hora». */
export function timeLeft(expiresAt, now = Date.now()) {
  const ms = new Date(expiresAt).getTime() - now
  const hours = ms / 3_600_000
  if (hours >= 36) return `en ${Math.round(hours / 24)} días`
  if (hours >= 23.5) return 'en 1 día'
  if (hours >= 1.5) return `en ${Math.round(hours)} horas`
  if (hours >= 1) return 'en 1 hora'
  return 'en menos de una hora'
}
