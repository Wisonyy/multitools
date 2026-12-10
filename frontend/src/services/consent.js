/*
 * Consentimiento de cookies y Google Tag Manager (modo básico).
 *
 * - Tag Manager NO se descarga hasta que el visitante pulsa «Aceptar».
 * - Si rechaza, no se carga nada de Google (ni analítica ni publicidad).
 * - Antes de cargarlo se fija el «modo de consentimiento» de Google: todo denegado
 *   por defecto y concedido solo tras aceptar, para que las etiquetas lo respeten.
 * - Solo funciona si VITE_GTM_ID está configurado (en .env.production): en local no mide nada.
 */

export const CONSENT_KEY = 'mto-consent-v1'
export const OPEN_SETTINGS_EVENT = 'mto-open-cookie-settings'
const GTM_ID_PATTERN = /^GTM-[A-Z0-9]{4,12}$/

const DENIED = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
}
const GRANTED = {
  ad_storage: 'granted',
  ad_user_data: 'granted',
  ad_personalization: 'granted',
  analytics_storage: 'granted',
}

/** ID del contenedor si es válido; si no, cadena vacía (y no se carga nada). */
export function validGtmId(id) {
  const value = String(id ?? '').trim()
  return GTM_ID_PATTERN.test(value) ? value : ''
}

export const GTM_ID = validGtmId(import.meta.env.VITE_GTM_ID)

/** Elección guardada: 'granted', 'denied' o null si aún no ha elegido. */
export function getChoice(storage = globalThis.localStorage) {
  try {
    const value = storage?.getItem(CONSENT_KEY)
    return value === 'granted' || value === 'denied' ? value : null
  } catch {
    return null // almacenamiento bloqueado (modo privado estricto)
  }
}

function saveChoice(choice, storage) {
  try {
    storage?.setItem(CONSENT_KEY, choice)
  } catch {
    // Si no se puede guardar, se volverá a preguntar en la próxima visita
  }
}

/** Carga Tag Manager con el consentimiento concedido. Solo una vez por página. */
export function loadTagManager(gtmId, win = globalThis.window, doc = globalThis.document) {
  if (!gtmId || !win || !doc || win.__mtoGtmLoaded) return false
  win.__mtoGtmLoaded = true
  win.dataLayer = win.dataLayer || []
  win.gtag = function gtag() {
    win.dataLayer.push(arguments)
  }
  win.gtag('consent', 'default', { ...DENIED, wait_for_update: 500 })
  win.gtag('consent', 'update', GRANTED)
  win.gtag('js', new Date())

  const script = doc.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`
  doc.head.appendChild(script)
  return true
}

/** Al abrir la web: si ya aceptó antes, carga Tag Manager. */
export function initConsent(gtmId = GTM_ID, storage = globalThis.localStorage, win, doc) {
  if (gtmId && getChoice(storage) === 'granted') return loadTagManager(gtmId, win, doc)
  return false
}

/** Borra las cookies de Google Analytics y Ads de este dominio (al retirar el consentimiento). */
export function clearGoogleCookies(doc = globalThis.document) {
  if (!doc) return
  const host = doc.location?.hostname ?? ''
  const domains = ['', host, `.${host}`, `.${host.split('.').slice(-2).join('.')}`]
  for (const part of doc.cookie.split(';')) {
    const name = part.split('=')[0].trim()
    if (!/^(_ga|_gid|_gat|_gcl|_fbp|__gads|__gpi)/.test(name)) continue
    for (const domain of domains) {
      doc.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain ? `; domain=${domain}` : ''}`
    }
  }
}

/**
 * Guarda la elección del visitante.
 * Aceptar: carga Tag Manager al momento. Rechazar después de haber aceptado:
 * borra las cookies de Google y recarga para descargar Tag Manager de la página.
 */
export function setChoice(choice, { gtmId = GTM_ID, storage = globalThis.localStorage, win = globalThis.window, doc = globalThis.document } = {}) {
  if (choice !== 'granted' && choice !== 'denied') throw new Error('Elección no válida')
  saveChoice(choice, storage)
  if (choice === 'granted') {
    loadTagManager(gtmId, win, doc)
    return
  }
  if (win?.__mtoGtmLoaded) {
    win.gtag?.('consent', 'update', DENIED)
    clearGoogleCookies(doc)
    win.location?.reload()
  }
}

/** Abre el aviso de cookies (desde el enlace «Configurar cookies» del pie). */
export function openCookieSettings(win = globalThis.window) {
  win?.dispatchEvent(new Event(OPEN_SETTINGS_EVENT))
}
