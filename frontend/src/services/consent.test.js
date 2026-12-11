import { describe, it, expect, beforeEach } from 'vitest'
import { validGtmId, validAdsenseClient, getChoice, setChoice, initConsent, loadTagManager, CONSENT_KEY, ADSENSE_CLIENT } from './consent.js'

function memoryStorage(initial = {}) {
  const data = { ...initial }
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v)
    },
    data,
  }
}

function fakeDom() {
  const appended = []
  const doc = {
    cookie: '',
    location: { hostname: 'multitoools.com' },
    head: { appendChild: (el) => appended.push(el) },
    createElement: (tag) => ({ tag }),
  }
  const win = { reloaded: 0, location: { reload() { win.reloaded += 1 } } }
  return { doc, win, appended }
}

describe('validGtmId', () => {
  it('acepta solo IDs con formato de contenedor', () => {
    expect(validGtmId('GTM-TQ4JRJG3')).toBe('GTM-TQ4JRJG3')
    expect(validGtmId(' GTM-TQ4JRJG3 ')).toBe('GTM-TQ4JRJG3')
    expect(validGtmId('')).toBe('')
    expect(validGtmId(undefined)).toBe('')
    expect(validGtmId('GTM-x"><script>')).toBe('')
    expect(validGtmId('G-ABC123')).toBe('')
  })
})

describe('consentimiento', () => {
  let dom
  beforeEach(() => {
    dom = fakeDom()
  })

  it('sin elección no carga Tag Manager', () => {
    const storage = memoryStorage()
    expect(getChoice(storage)).toBeNull()
    expect(initConsent('GTM-TQ4JRJG3', storage, dom.win, dom.doc)).toBe(false)
    expect(dom.appended).toHaveLength(0)
  })

  it('si rechazó no carga nada', () => {
    const storage = memoryStorage({ [CONSENT_KEY]: 'denied' })
    expect(initConsent('GTM-TQ4JRJG3', storage, dom.win, dom.doc)).toBe(false)
    expect(dom.appended).toHaveLength(0)
  })

  it('sin ID configurado no carga nada aunque haya aceptado', () => {
    const storage = memoryStorage({ [CONSENT_KEY]: 'granted' })
    expect(initConsent('', storage, dom.win, dom.doc)).toBe(false)
    expect(dom.appended).toHaveLength(0)
  })

  it('al aceptar carga Tag Manager una sola vez, con consentimiento denegado por defecto y luego concedido', () => {
    const storage = memoryStorage()
    setChoice('granted', { gtmId: 'GTM-TQ4JRJG3', storage, win: dom.win, doc: dom.doc })
    expect(storage.data[CONSENT_KEY]).toBe('granted')
    expect(dom.appended).toHaveLength(1)
    expect(dom.appended[0].src).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-TQ4JRJG3')
    const calls = dom.win.dataLayer.map((args) => Array.from(args))
    expect(calls[0][0]).toBe('consent')
    expect(calls[0][1]).toBe('default')
    expect(calls[0][2].analytics_storage).toBe('denied')
    expect(calls[1][1]).toBe('update')
    expect(calls[1][2].analytics_storage).toBe('granted')
    expect(loadTagManager('GTM-TQ4JRJG3', dom.win, dom.doc)).toBe(false)
    expect(dom.appended).toHaveLength(1)
  })

  it('en la siguiente visita, si aceptó, lo carga', () => {
    const storage = memoryStorage({ [CONSENT_KEY]: 'granted' })
    expect(initConsent('GTM-TQ4JRJG3', storage, dom.win, dom.doc)).toBe(true)
    expect(dom.appended).toHaveLength(1)
  })

  it('al retirar el consentimiento deniega, borra cookies de Google y recarga', () => {
    const storage = memoryStorage()
    setChoice('granted', { gtmId: 'GTM-TQ4JRJG3', storage, win: dom.win, doc: dom.doc })
    dom.doc.cookie = '_ga=GA1.1.123; mt_session=abc'
    const written = []
    Object.defineProperty(dom.doc, 'cookie', {
      get: () => '_ga=GA1.1.123; mt_session=abc',
      set: (v) => written.push(v),
    })
    setChoice('denied', { gtmId: 'GTM-TQ4JRJG3', storage, win: dom.win, doc: dom.doc })
    expect(storage.data[CONSENT_KEY]).toBe('denied')
    const last = Array.from(dom.win.dataLayer.at(-1))
    expect(last[1]).toBe('update')
    expect(last[2].ad_storage).toBe('denied')
    expect(written.every((c) => c.startsWith('_ga='))).toBe(true)
    expect(written.length).toBeGreaterThan(0)
    expect(dom.win.reloaded).toBe(1)
  })

  it('rechazar sin haber cargado nada no recarga la página', () => {
    const storage = memoryStorage()
    setChoice('denied', { gtmId: 'GTM-TQ4JRJG3', storage, win: dom.win, doc: dom.doc })
    expect(dom.win.reloaded).toBe(0)
  })

  it('no rompe si el almacenamiento está bloqueado', () => {
    const blocked = { getItem() { throw new Error('bloqueado') }, setItem() { throw new Error('bloqueado') } }
    expect(getChoice(blocked)).toBeNull()
    expect(() => setChoice('denied', { storage: blocked, win: dom.win, doc: dom.doc })).not.toThrow()
  })

  const ADS = 'ca-pub-5938828266314360'
  const ADS_SRC = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADS}`

  it('AdSense no se carga sin elección ni si rechazó', () => {
    expect(initConsent('GTM-TQ4JRJG3', memoryStorage(), dom.win, dom.doc, ADS)).toBe(false)
    expect(initConsent('GTM-TQ4JRJG3', memoryStorage({ [CONSENT_KEY]: 'denied' }), dom.win, dom.doc, ADS)).toBe(false)
    setChoice('denied', { gtmId: 'GTM-TQ4JRJG3', adsClient: ADS, storage: memoryStorage(), win: dom.win, doc: dom.doc })
    expect(dom.appended).toHaveLength(0)
  })

  it('al aceptar carga AdSense una sola vez, con crossorigin', () => {
    const storage = memoryStorage()
    setChoice('granted', { gtmId: 'GTM-TQ4JRJG3', adsClient: ADS, storage, win: dom.win, doc: dom.doc })
    setChoice('granted', { gtmId: 'GTM-TQ4JRJG3', adsClient: ADS, storage, win: dom.win, doc: dom.doc })
    const ads = dom.appended.filter((el) => el.src === ADS_SRC)
    expect(ads).toHaveLength(1)
    expect(ads[0].crossOrigin).toBe('anonymous')
    expect(ads[0].async).toBe(true)
  })

  it('en la siguiente visita, si aceptó, carga AdSense y Tag Manager', () => {
    const storage = memoryStorage({ [CONSENT_KEY]: 'granted' })
    expect(initConsent('GTM-TQ4JRJG3', storage, dom.win, dom.doc, ADS)).toBe(true)
    expect(dom.appended.map((el) => el.src)).toContain(ADS_SRC)
  })

  it('al retirar el consentimiento recarga para quitar los anuncios', () => {
    const storage = memoryStorage()
    setChoice('granted', { gtmId: 'GTM-TQ4JRJG3', adsClient: ADS, storage, win: dom.win, doc: dom.doc })
    setChoice('denied', { gtmId: 'GTM-TQ4JRJG3', adsClient: ADS, storage, win: dom.win, doc: dom.doc })
    expect(dom.win.reloaded).toBe(1)
  })

  it('validAdsenseClient solo acepta IDs de editor', () => {
    expect(validAdsenseClient(ADS)).toBe(ADS)
    expect(validAdsenseClient('')).toBe('')
    expect(validAdsenseClient('ca-pub-1"><script>')).toBe('')
    expect(validAdsenseClient('pub-5938828266314360')).toBe('')
  })

  it('en desarrollo y pruebas no se piden anuncios', () => {
    expect(ADSENSE_CLIENT).toBe('')
  })
})
