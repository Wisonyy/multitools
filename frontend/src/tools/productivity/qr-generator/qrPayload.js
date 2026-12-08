/**
 * Construye el contenido ("payload") del QR según el tipo elegido
 * y valida los datos. Funciones puras, sin dependencias.
 */
export const MAX_TEXT = 1500

/** Escapa los caracteres especiales del formato WIFI: ( \ ; , : " ) */
const escapeWifi = (s) => s.replace(/([\;,:"])/g, '\\$1')
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)

export const qrTypes = [
  { id: 'text', label: 'Enlace o texto' },
  { id: 'wifi', label: 'Wi-Fi' },
  { id: 'email', label: 'Correo' },
  { id: 'phone', label: 'Teléfono' },
]

/**
 * Devuelve { payload, error, note }.
 * - payload: texto final que se codifica en el QR (null si hay error o está vacío).
 * - error: mensaje para el usuario.
 * - note: aviso no bloqueante.
 */
export function buildPayload(type, data) {
  switch (type) {
    case 'text': {
      const text = (data.text ?? '').trim()
      if (!text) return { payload: null }
      if (text.length > MAX_TEXT) return { payload: null, error: `El texto es demasiado largo para un QR legible (máximo ${MAX_TEXT} caracteres).` }
      if (/^www\.[^\s]+\.[^\s]+$/i.test(text)) {
        return { payload: `https://${text}`, note: 'Hemos añadido «https://» delante para que los móviles lo abran como enlace.' }
      }
      return { payload: text }
    }
    case 'wifi': {
      const ssid = data.ssid ?? ''
      const security = data.security ?? 'WPA'
      const password = data.password ?? ''
      if (!ssid.trim()) return { payload: null }
      if (new TextEncoder().encode(ssid).length > 32) return { payload: null, error: 'El nombre de la red (SSID) puede tener como máximo 32 caracteres.' }
      if (security !== 'nopass' && !password) return { payload: null, error: 'Escribe la contraseña de la red o elige «Sin contraseña».' }
      if (security === 'WPA' && password.length < 8) return { payload: null, error: 'Las contraseñas WPA/WPA2 tienen al menos 8 caracteres.' }
      const pass = security === 'nopass' ? '' : `P:${escapeWifi(password)};`
      return { payload: `WIFI:T:${security};S:${escapeWifi(ssid)};${pass}H:${data.hidden ? 'true' : 'false'};;` }
    }
    case 'email': {
      const to = (data.to ?? '').trim()
      if (!to) return { payload: null }
      if (!isEmail(to)) return { payload: null, error: 'Escribe un correo válido, por ejemplo nombre@ejemplo.com' }
      const params = []
      if (data.subject?.trim()) params.push(`subject=${encodeURIComponent(data.subject.trim())}`)
      if (data.body?.trim()) params.push(`body=${encodeURIComponent(data.body.trim())}`)
      const payload = `mailto:${to}${params.length ? `?${params.join('&')}` : ''}`
      if (payload.length > MAX_TEXT) return { payload: null, error: 'El mensaje es demasiado largo para un QR.' }
      return { payload }
    }
    case 'phone': {
      const raw = (data.phone ?? '').trim()
      if (!raw) return { payload: null }
      const clean = raw.replace(/[\s\-().]/g, '')
      if (!/^\+?\d{6,15}$/.test(clean)) return { payload: null, error: 'Escribe un teléfono válido: solo números, con el prefijo internacional si quieres (ej. +34 600 000 000).' }
      return { payload: `tel:${clean}` }
    }
    default:
      return { payload: null, error: 'Tipo de QR no válido.' }
  }
}

/** Contraste entre dos colores hex (#rrggbb), de 1 a 21 (fórmula WCAG). */
export function contrastRatio(hexA, hexB) {
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [a, b] = [lum(hexA), lum(hexB)].sort((x, y) => y - x)
  return (a + 0.05) / (b + 0.05)
}

/** Aviso si los colores elegidos pueden hacer que el QR no se lea. */
export function colorWarning(dark, light) {
  if (contrastRatio(dark, light) < 4) return 'Hay poco contraste entre los colores: es posible que algunos móviles no puedan leer el QR.'
  const lum = (hex) => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16)
  if (lum(dark) > lum(light)) return 'El color del código es más claro que el fondo. Algunos lectores no leen QR invertidos.'
  return null
}
