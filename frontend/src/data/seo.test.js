import { describe, it, expect } from 'vitest'
import { buildRoutes, toolDescription, toolTitle } from './seo.js'
import { tools } from './tools.js'

describe('SEO', () => {
  const routes = buildRoutes('https://ejemplo.com')

  it('cada herramienta tiene su propia URL, título y descripción', () => {
    for (const t of tools.filter((x) => x.component)) {
      const r = routes.find((x) => x.path === `/${t.slug}`)
      expect(r, t.slug).toBeTruthy()
      expect(r.title).toBe(`${toolTitle(t)} | MultiTools Online`)
      expect(r.jsonLd[0].url).toBe(`https://ejemplo.com/${t.slug}`)
    }
  })

  it('no hay URL ni títulos repetidos', () => {
    expect(new Set(routes.map((r) => r.path)).size).toBe(routes.length)
    expect(new Set(routes.map((r) => r.title)).size).toBe(routes.length)
  })

  it('descripciones de longitud razonable para Google', () => {
    for (const r of routes) {
      expect(r.description.length, r.path).toBeGreaterThan(40)
      expect(r.description.length, r.path).toBeLessThanOrEqual(170)
    }
    expect(toolDescription({ description: 'Une PDF.' })).toBe('Une PDF. Gratis, sin registro y desde tu navegador.')
  })
})
