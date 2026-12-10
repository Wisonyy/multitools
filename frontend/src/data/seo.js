/**
 * Datos SEO compartidos por la web (componente Seo) y por el generador de páginas estáticas
 * (scripts/prerender.mjs), para que Google vea lo mismo con y sin JavaScript.
 */
import { categories } from './categories.js'
import { tools, getToolsByCategory } from './tools.js'

export const SITE_NAME = 'MultiTools Online'

/** Título con el que cada herramienta aparece en Google: «Unir PDF gratis en línea». */
export const toolTitle = (tool) => `${tool.name} gratis en línea`
/** Descripción para Google: la de la herramienta y, si es corta, una coletilla útil (máx. ~160 caracteres). */
export function toolDescription(tool) {
  const extra = ' Gratis, sin registro y desde tu navegador.'
  return tool.description.length + extra.length <= 160 ? tool.description + extra : tool.description
}
export const categoryTitle = (category) => `Herramientas ${category.name} gratis`

export const HOME_DESCRIPTION = `${tools.length} herramientas gratuitas en línea: unir, dividir y convertir PDF, calculadoras de edad, préstamos y porcentajes, generador de QR, citas APA, promedio de notas y más.`

export const LEGAL = {
  privacidad: { title: 'Política de privacidad', description: 'Cómo trata MultiTools Online tus datos y tus archivos: procesamiento en el navegador, cuentas opcionales con Google y borrado a los 5 días.' },
  terminos: { title: 'Términos de uso', description: 'Condiciones de uso de las herramientas gratuitas de MultiTools Online.' },
  cookies: { title: 'Política de cookies', description: 'Qué cookies usa MultiTools Online: solo una cookie técnica de sesión si inicias sesión.' },
}

const APP_CATEGORY = { pdf: 'UtilitiesApplication', calculadoras: 'UtilitiesApplication', productividad: 'ProductivityApplication', educacion: 'EducationalApplication' }

const breadcrumb = (siteUrl, items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${siteUrl}${path}` })),
})

/**
 * Todas las páginas que deben aparecer en Google.
 * @returns {{ path: string, title: string, description: string, heading: string, links: { href: string, text: string }[], jsonLd: object[] }[]}
 */
export function buildRoutes(siteUrl) {
  const routes = [
    {
      path: '/',
      title: `${SITE_NAME} – Herramientas gratuitas en línea`,
      description: HOME_DESCRIPTION,
      heading: 'Todas las herramientas que necesitas, en un solo lugar',
      links: [...categories.map((c) => ({ href: `/categoria/${c.id}`, text: c.name })), ...tools.map((t) => ({ href: `/${t.slug}`, text: t.name }))],
      jsonLd: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: `${siteUrl}/`, inLanguage: 'es' }],
    },
  ]

  for (const c of categories) {
    const list = getToolsByCategory(c.id)
    routes.push({
      path: `/categoria/${c.id}`,
      title: `${categoryTitle(c)} | ${SITE_NAME}`,
      description: c.description,
      heading: `Herramientas ${c.name}`,
      links: list.map((t) => ({ href: `/${t.slug}`, text: t.name })),
      jsonLd: [breadcrumb(siteUrl, [['Inicio', '/'], [c.name, `/categoria/${c.id}`]])],
    })
  }

  for (const t of tools) {
    if (!t.component) continue // herramientas en desarrollo: no se indexan
    const c = categories.find((x) => x.id === t.category)
    const related = getToolsByCategory(t.category).filter((x) => x.slug !== t.slug)
    routes.push({
      path: `/${t.slug}`,
      title: `${toolTitle(t)} | ${SITE_NAME}`,
      description: toolDescription(t),
      heading: t.name,
      links: [{ href: `/categoria/${c.id}`, text: `Más herramientas ${c.name}` }, ...related.map((x) => ({ href: `/${x.slug}`, text: x.name }))],
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: t.name,
          url: `${siteUrl}/${t.slug}`,
          description: toolDescription(t),
          applicationCategory: APP_CATEGORY[t.category] ?? 'UtilitiesApplication',
          operatingSystem: 'Cualquiera (navegador web)',
          inLanguage: 'es',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        },
        breadcrumb(siteUrl, [['Inicio', '/'], [c.name, `/categoria/${c.id}`], [t.name, `/${t.slug}`]]),
      ],
    })
  }

  for (const [page, meta] of Object.entries(LEGAL)) {
    routes.push({ path: `/${page}`, title: `${meta.title} | ${SITE_NAME}`, description: meta.description, heading: meta.title, links: [{ href: '/', text: 'Inicio' }], jsonLd: [] })
  }
  return routes
}
