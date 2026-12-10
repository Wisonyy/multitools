/**
 * Cliente del backend (FastAPI) para las herramientas que necesitan servidor.
 * Usa XMLHttpRequest en lugar de fetch para poder mostrar el progreso de subida.
 */
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const TIMEOUT_MS = 5 * 60 * 1000

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/** Mensaje claro según el código de error del servidor. */
export function messageForStatus(status, detail) {
  if (detail) return detail
  if (status === 413) return 'El archivo es demasiado grande.'
  if (status === 503) return 'El servidor está ocupado. Inténtalo de nuevo en unos segundos.'
  if (status >= 500) return 'El servidor no pudo procesar el archivo. Inténtalo más tarde.'
  return 'No se pudo procesar el archivo.'
}

/**
 * Envía un formulario con un archivo y recibe un archivo.
 * @param {string} path - p. ej. '/api/pdf/compress'
 * @param {FormData} form
 * @param {{ onUploadProgress?: (fraction: number) => void, signal?: AbortSignal }} options
 * @returns {Promise<{ data: Uint8Array, headers: (name: string) => string | null }>}
 */
export function postFile(path, form, { onUploadProgress, signal } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${API_URL}${path}`)
    xhr.responseType = 'arraybuffer'
    xhr.timeout = TIMEOUT_MS

    if (onUploadProgress) {
      xhr.upload.onprogress = (e) => e.lengthComputable && onUploadProgress(e.loaded / e.total)
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({ data: new Uint8Array(xhr.response), headers: (name) => xhr.getResponseHeader(name) })
        return
      }
      let detail = ''
      try {
        detail = JSON.parse(new TextDecoder().decode(xhr.response))?.detail
        if (typeof detail !== 'string') detail = ''
      } catch {
        // respuesta sin JSON (p. ej. un proxy caído)
      }
      reject(new ApiError(messageForStatus(xhr.status, detail), xhr.status))
    }
    xhr.onerror = () =>
      reject(new ApiError('No se pudo conectar con el servidor. Comprueba tu conexión o inténtalo más tarde.'))
    xhr.ontimeout = () => reject(new ApiError('El servidor tardó demasiado en responder. Prueba con un archivo más pequeño.'))
    xhr.onabort = () => reject(new ApiError('Operación cancelada.'))
    signal?.addEventListener('abort', () => xhr.abort())

    xhr.send(form)
  })
}

/** Petición JSON (GET si no hay cuerpo, POST si lo hay). Devuelve el JSON de la respuesta. */
export async function requestJson(path, { body, signal } = {}) {
  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    throw new ApiError('No se pudo conectar con el servidor. Comprueba tu conexión o inténtalo más tarde.')
  }
  let data = null
  try {
    data = await response.json()
  } catch {
    // respuesta sin JSON
  }
  if (!response.ok) {
    const detail = typeof data?.detail === 'string' ? data.detail : ''
    throw new ApiError(messageForStatus(response.status, detail), response.status)
  }
  return data
}
