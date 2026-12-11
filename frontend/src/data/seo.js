/**
 * Datos SEO compartidos por la web (componente Seo) y por el generador de páginas estáticas
 * (scripts/prerender.mjs), para que Google vea lo mismo con y sin JavaScript.
 */
import { categories } from './categories.js'
import { tools, getToolsByCategory } from './tools.js'
import { CONTACT_EMAIL, LEGAL_PAGES } from './legal.js'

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
  'acerca-de': { title: 'Acerca de', description: 'Qué es MultiTools Online, cómo funcionan sus herramientas gratuitas y cómo contactarnos.' },
  privacidad: { title: 'Política de privacidad', description: 'Cómo trata MultiTools Online tus datos y tus archivos: procesamiento en el navegador, cuentas opcionales con Google y borrado a los 5 días.' },
  terminos: { title: 'Términos de uso', description: 'Condiciones de uso de las herramientas gratuitas de MultiTools Online.' },
  cookies: { title: 'Política de cookies', description: 'Qué cookies usa MultiTools Online: una cookie técnica de sesión y, solo si las aceptas, cookies de medición y publicidad de Google.' },
}

const APP_CATEGORY = { pdf: 'UtilitiesApplication', calculadoras: 'UtilitiesApplication', productividad: 'ProductivityApplication', educacion: 'EducationalApplication' }

/** Quién está detrás de la web (datos estructurados de Organization). */
export const organization = (siteUrl) => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${siteUrl}/#organization`,
  name: SITE_NAME,
  url: `${siteUrl}/`,
  logo: `${siteUrl}/icon.svg`,
  description: 'Herramientas gratuitas en línea para trabajar con PDF, hacer cálculos, ser más productivo y estudiar.',
  email: CONTACT_EMAIL,
  contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: CONTACT_EMAIL, availableLanguage: ['es'] },
})

const breadcrumb = (siteUrl, items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${siteUrl}${path}` })),
})

/**
 * Todas las páginas que deben aparecer en Google.
 * sections: texto de la página («Acerca de» y legales) para las versiones sin JavaScript y en Markdown.
 * @returns {{ path: string, title: string, description: string, heading: string, links: { href: string, text: string }[], jsonLd: object[], sections?: [string, string][] }[]}
 */
export function buildRoutes(siteUrl) {
  const routes = [
    {
      path: '/',
      title: `${SITE_NAME} – Herramientas gratuitas en línea`,
      description: HOME_DESCRIPTION,
      heading: 'Todas las herramientas que necesitas, en un solo lugar',
      links: [...categories.map((c) => ({ href: `/categoria/${c.id}`, text: c.name })), ...tools.map((t) => ({ href: `/${t.slug}`, text: t.name }))],
      jsonLd: [
        { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: `${siteUrl}/`, inLanguage: 'es', publisher: { '@id': `${siteUrl}/#organization` } },
        organization(siteUrl),
        {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: `Herramientas de ${SITE_NAME}`,
          itemListElement: tools
            .filter((t) => t.component)
            .map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, url: `${siteUrl}/${t.slug}` })),
        },
      ],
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
    const about = page === 'acerca-de'
    routes.push({
      path: `/${page}`,
      title: `${meta.title} | ${SITE_NAME}`,
      description: meta.description,
      heading: LEGAL_PAGES[page].title,
      sections: LEGAL_PAGES[page].sections,
      links: [{ href: '/', text: 'Inicio' }],
      jsonLd: about
        ? [
            { '@context': 'https://schema.org', '@type': 'AboutPage', name: LEGAL_PAGES[page].title, url: `${siteUrl}/${page}`, inLanguage: 'es', about: { '@id': `${siteUrl}/#organization` } },
            organization(siteUrl),
          ]
        : [],
    })
  }
  return routes
}
