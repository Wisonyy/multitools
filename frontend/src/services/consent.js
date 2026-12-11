/*
 * Consentimiento de cookies: Google Tag Manager (medición) y Google AdSense (anuncios automáticos).
 *
 * - Ni Tag Manager ni AdSense se descargan hasta que el visitante pulsa «Aceptar».
 * - Si rechaza, no se carga nada de Google (ni analítica ni publicidad) y no ve anuncios.
 * - Antes de cargarlo se fija el «modo de consentimiento» de Google: todo denegado
 *   por defecto y concedido solo tras aceptar, para que las etiquetas lo respeten.
 * - Solo funciona si VITE_GTM_ID está configurado (en .env.production): en local no mide nada.
 */

// v2 (diciembre de 2026): el aviso pasó a incluir publicidad; quien aceptó solo la medición vuelve a elegir
export const CONSENT_KEY = 'mto-consent-v2'
export const OPEN_SETTINGS_EVENT = 'mto-open-cookie-settings'
const GTM_ID_PATTERN = /^GTM-[A-Z0-9]{4,12}$/
const ADSENSE_PATTERN = /^ca-pub-\d{10,20}$/
/** Cuenta de AdSense aprobada (es pública: también está en index.html y en ads.txt). */
const ADSENSE_DEFAULT = 'ca-pub-5938828266314360'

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

/** ID de AdSense si es válido; si no, cadena vacía (y no se cargan anuncios). */
export function validAdsenseClient(id) {
  const value = String(id ?? '').trim()
  return ADSENSE_PATTERN.test(value) ? value : ''
}

// Solo en la web publicada: en local no se piden anuncios (Google prohíbe generar impresiones propias)
export const ADSENSE_CLIENT = import.meta.env.PROD
  ? validAdsenseClient(import.meta.env.VITE_ADSENSE_CLIENT) || ADSENSE_DEFAULT
  : ''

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

/** Carga el código de anuncios automáticos de AdSense. Solo una vez por página. */
export function loadAdSense(client, win = globalThis.window, doc = globalThis.document) {
  if (!client || !win || !doc || win.__mtoAdsLoaded) return false
  win.__mtoAdsLoaded = true
  const script = doc.createElement('script')
  script.async = true
  script.crossOrigin = 'anonymous'
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`
  doc.head.appendChild(script)
  return true
}

/** ¿Puede cargarse AdSense? Solo si el visitante aceptó (lo usa también AdSlot). */
export const adsAllowed = (storage = globalThis.localStorage) => Boolean(GTM_ID && ADSENSE_CLIENT) && getChoice(storage) === 'granted'

/** Al abrir la web: si ya aceptó antes, carga Tag Manager y AdSense. */
export function initConsent(gtmId = GTM_ID, storage = globalThis.localStorage, win, doc, adsClient = ADSENSE_CLIENT) {
  if (!gtmId || getChoice(storage) !== 'granted') return false
  loadAdSense(adsClient, win, doc)
  return loadTagManager(gtmId, win, doc)
}

/** Borra las cookies de Google Analytics y Ads de este dominio (al retirar el consentimiento). */
export function clearGoogleCookies(doc = globalThis.document) {
  if (!doc) return
  const host = doc.location?.hostname ?? ''
  const domains = ['', host, `.${host}`, `.${host.split('.').slice(-2).join('.')}`]
  for (const part of doc.cookie.split(';')) {
    const name = part.split('=')[0].trim()
    if (!/^(_ga|_gid|_gat|_gcl|_fbp|__gads|__gpi|__eoi)/.test(name)) continue
    for (const domain of domains) {
      doc.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain ? `; domain=${domain}` : ''}`
    }
  }
}

/**
 * Guarda la elección del visitante.
 * Aceptar: carga Tag Manager y AdSense al momento. Rechazar después de haber aceptado:
 * borra las cookies de Google y recarga para quitar Tag Manager y los anuncios de la página.
 */
export function setChoice(choice, { gtmId = GTM_ID, adsClient = ADSENSE_CLIENT, storage = globalThis.localStorage, win = globalThis.window, doc = globalThis.document } = {}) {
  if (choice !== 'granted' && choice !== 'denied') throw new Error('Elección no válida')
  saveChoice(choice, storage)
  if (choice === 'granted') {
    if (gtmId) loadAdSense(adsClient, win, doc)
    loadTagManager(gtmId, win, doc)
    return
  }
  if (win?.__mtoGtmLoaded || win?.__mtoAdsLoaded) {
    win.gtag?.('consent', 'update', DENIED)
    clearGoogleCookies(doc)
    win.location?.reload()
  }
}

/** Abre el aviso de cookies (desde el enlace «Configurar cookies» del pie). */
export function openCookieSettings(win = globalThis.window) {
  win?.dispatchEvent(new Event(OPEN_SETTINGS_EVENT))
}
