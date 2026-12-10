/**
 * Metadatos SEO por página.
 * React 19 mueve automáticamente <title>, <meta> y <link> al <head>,
 * así que no hace falta ninguna librería extra.
 */
const SITE_NAME = 'MultiTools Online'
const SITE_URL = (import.meta.env.VITE_SITE_URL || '').replace(/\/$/, '')

export default function Seo({ title, description, path = '/', noindex = false }) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} – Herramientas gratuitas en línea`
  const canonical = SITE_URL ? `${SITE_URL}${path}` : null

  return (
    <>
      <title>{fullTitle}</title>
      {description && <meta name="description" content={description} />}
      {noindex && <meta name="robots" content="noindex" />}
      {canonical && <link rel="canonical" href={canonical} />}
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      {description && <meta property="og:description" content={description} />}
      <meta property="og:type" content="website" />
      <meta property="og:locale" content="es_ES" />
      {canonical && <meta property="og:url" content={canonical} />}
    </>
  )
}
