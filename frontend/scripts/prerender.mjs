/**
 * Tras «vite build»: crea un HTML por página (dist/<ruta>/index.html) con su título, descripción,
 * URL canónica, datos estructurados y un contenido básico, para que Google indexe cada herramienta
 * con su propia URL aunque no ejecute JavaScript. Crea también sitemap.xml, robots.txt y 404.html.
 *
 * Necesita VITE_SITE_URL (la URL pública, p. ej. https://tudominio.com) en .env.production o en el entorno.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const env = loadEnv('production', root, 'VITE_')
const siteUrl = (process.env.VITE_SITE_URL || env.VITE_SITE_URL || '').replace(/\/$/, '')
// Mismas herramientas visibles que en la web (VITE_BACKEND=off oculta las que necesitan servidor)
process.env.VITE_BACKEND ??= env.VITE_BACKEND ?? ''
const { buildRoutes, SITE_NAME, HOME_DESCRIPTION } = await import('../src/data/seo.js')
const { CONTACT_EMAIL } = await import('../src/data/legal.js')
const { categories } = await import('../src/data/categories.js')
const { tools } = await import('../src/data/tools.js')

if (!/^https:\/\/[^/]+$/.test(siteUrl)) {
  console.warn('⚠ VITE_SITE_URL no está definida (o no es https://dominio). Se generan las páginas sin URL canónica ni sitemap.')
}

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
// JSON dentro de <script>: se escapa «<» para que nadie pueda cerrar la etiqueta
const jsonForScript = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c')

const template = readFileSync(join(dist, 'index.html'), 'utf8')
if (!template.includes('<div id="root"></div>')) throw new Error('No se encontró <div id="root"></div> en dist/index.html')

/** Etiquetas del <head> de cada página. data-prerender: la web las quita al arrancar y React pone las suyas. */
function headTags(route, { noindex = false } = {}) {
  const url = siteUrl ? `${siteUrl}${route.path}` : ''
  const tags = [
    `<title data-prerender>${escape(route.title)}</title>`,
    `<meta data-prerender name="description" content="${escape(route.description)}" />`,
    noindex ? '<meta data-prerender name="robots" content="noindex" />' : '',
    url ? `<link data-prerender rel="canonical" href="${escape(url)}" />` : '',
    `<meta data-prerender property="og:site_name" content="${SITE_NAME}" />`,
    `<meta data-prerender property="og:title" content="${escape(route.title)}" />`,
    `<meta data-prerender property="og:description" content="${escape(route.description)}" />`,
    '<meta data-prerender property="og:type" content="website" />',
    '<meta data-prerender property="og:locale" content="es_ES" />',
    url ? `<meta data-prerender property="og:url" content="${escape(url)}" />` : '',
    noindex ? '' : `<link data-prerender rel="alternate" type="text/markdown" href="${escape(mdPath(route.path))}" />`,
    ...(siteUrl ? route.jsonLd : []).map((d) => `<script data-prerender type="application/ld+json">${jsonForScript(d)}</script>`),
  ]
  return tags.filter(Boolean).join('\n    ')
}

/** Enlaces de información en todas las páginas: los agentes los usan para saber quién está detrás. */
const INFO_LINKS = [
  { href: '/acerca-de', text: 'Acerca de' },
  { href: `mailto:${CONTACT_EMAIL}`, text: `Contacto: ${CONTACT_EMAIL}` },
  { href: '/terminos', text: 'Términos de uso' },
  { href: '/privacidad', text: 'Política de privacidad' },
  { href: '/cookies', text: 'Política de cookies' },
]

/** Ruta de la versión Markdown de una página (/unir-pdf → /unir-pdf/index.md). */
const mdPath = (path) => (path === '/' ? '/index.md' : `${path}/index.md`)

/** Contenido visible sin JavaScript (React lo sustituye al cargar). */
function body(route) {
  const links = route.links.map((l) => `<li><a href="${escape(l.href)}">${escape(l.text)}</a></li>`).join('')
  const sections = (route.sections ?? []).map(([h, t]) => `<h2>${escape(h)}</h2><p>${escape(t)}</p>`).join('')
  const info = INFO_LINKS.map((l) => `<a href="${escape(l.href)}">${escape(l.text)}</a>`).join(' · ')
  return `<div id="root"><main style="max-width:48rem;margin:0 auto;padding:2.5rem 1rem;font-family:system-ui,sans-serif"><p><a href="/">${SITE_NAME}</a></p><h1>${escape(route.heading)}</h1><p>${escape(route.description)}</p>${sections}${links ? `<ul>${links}</ul>` : ''}<footer><p>${info}</p></footer></main></div>`
}

/** Versión Markdown de la página, para agentes que la piden con «Accept: text/markdown». */
function markdown(route) {
  const abs = (href) => (href.startsWith('/') && siteUrl ? siteUrl + href : href)
  const out = [`# ${route.heading}`, '', route.description, '']
  for (const [h, t] of route.sections ?? []) out.push(`## ${h}`, '', t, '')
  if (route.links.length) {
    out.push('## Enlaces', '', ...route.links.map((l) => `- [${l.text}](${abs(l.href)})`), '')
  }
  out.push('---', '', `${SITE_NAME} · ${INFO_LINKS.map((l) => `[${l.text}](${abs(l.href)})`).join(' · ')}`, '')
  return out.join('\n')
}

function render(route, options) {
  return template
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/<meta name="description"[^>]*>\s*/, '')
    .replace('</head>', `    ${headTags(route, options)}\n  </head>`)
    .replace('<div id="root"></div>', body(route))
}

const routes = buildRoutes(siteUrl)
for (const route of routes) {
  const file = route.path === '/' ? join(dist, 'index.html') : join(dist, route.path, 'index.html')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, render(route))
  writeFileSync(join(dirname(file), 'index.md'), markdown(route))
}

// Página 404 real (el servidor debe devolverla con código 404 para las URL que no existen)
writeFileSync(
  join(dist, '404.html'),
  render({ path: '/404', title: `Página no encontrada | ${SITE_NAME}`, description: 'La página que buscas no existe.', heading: 'Página no encontrada', links: [{ href: '/', text: 'Ver todas las herramientas' }], jsonLd: [] }, { noindex: true }),
)

// /cuenta no se indexa, pero debe existir como archivo para que el servidor no dé 404
mkdirSync(join(dist, 'cuenta'), { recursive: true })
writeFileSync(
  join(dist, 'cuenta', 'index.html'),
  render({ path: '/cuenta', title: `Mis archivos | ${SITE_NAME}`, description: 'Inicia sesión para guardar tus archivos durante 5 días.', heading: 'Mis archivos', links: [], jsonLd: [] }, { noindex: true }),
)

const today = new Date().toISOString().slice(0, 10)
if (siteUrl) {
  const urls = routes
    .map((r) => `  <url><loc>${escape(siteUrl + r.path)}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')
  writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
}
// Content-Signal: buscadores y asistentes pueden mostrar y citar la web, pero no usarla para entrenar modelos
writeFileSync(
  join(dist, 'robots.txt'),
  `User-agent: *\nContent-Signal: search=yes, ai-input=yes, ai-train=no\nAllow: /\nDisallow: /cuenta\nDisallow: /api/\n${siteUrl ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : ''}`,
)

// llms.txt (https://llmstxt.org): resumen de la web para asistentes de IA, con sus páginas clave
if (siteUrl) {
  const visible = tools.filter((t) => t.component)
  const lines = [`# ${SITE_NAME}`, '', `> ${HOME_DESCRIPTION}`, '',
    'Herramientas gratuitas, sin registro y en español. Casi todas funcionan en el navegador: los archivos no salen del dispositivo. Cada página tiene una versión en Markdown (añade index.md a la URL o pide Accept: text/markdown).', '']
  for (const c of categories) {
    const list = visible.filter((t) => t.category === c.id)
    if (!list.length) continue
    lines.push(`## ${c.name}`, '', ...list.map((t) => `- [${t.name}](${siteUrl}/${t.slug}): ${t.description}`), '')
  }
  lines.push('## Información', '',
    `- [Acerca de](${siteUrl}/acerca-de): qué es ${SITE_NAME} y cómo funciona`,
    `- [Contacto](mailto:${CONTACT_EMAIL}): ${CONTACT_EMAIL}`,
    `- [Términos de uso](${siteUrl}/terminos)`,
    `- [Política de privacidad](${siteUrl}/privacidad)`,
    `- [Política de cookies](${siteUrl}/cookies)`,
    '')
  writeFileSync(join(dist, 'llms.txt'), lines.join('\n'))
}

console.log(`SEO: ${routes.length} páginas generadas${siteUrl ? ` y sitemap.xml para ${siteUrl}` : ' (sin sitemap: falta VITE_SITE_URL)'}.`)
