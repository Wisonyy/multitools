import Seo from '../components/Seo.jsx'
import { LEGAL } from '../data/seo.js'
import { CONTACT_EMAIL, LEGAL_PAGES, LEGAL_UPDATED } from '../data/legal.js'

/** Muestra el texto y convierte el correo de contacto en un enlace mailto:. */
function WithEmailLink({ text }) {
  const parts = text.split(CONTACT_EMAIL)
  return parts.map((part, i) => (
    <span key={i}>
      {part}
      {i < parts.length - 1 && (
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-brand-700 underline">{CONTACT_EMAIL}</a>
      )}
    </span>
  ))
}

export default function LegalPage({ page }) {
  const content = LEGAL_PAGES[page]
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Seo title={LEGAL[page].title} description={LEGAL[page].description} path={`/${page}`} />
      <h1 className="text-3xl font-bold text-slate-900">{content.title}</h1>
      <p className="mt-2 text-sm text-slate-400">Última actualización: {LEGAL_UPDATED}</p>
      <div className="mt-8 space-y-6">
        {content.sections.map(([heading, text]) => (
          <section key={heading}>
            <h2 className="text-lg font-semibold text-slate-900">{heading}</h2>
            <p className="mt-1 leading-relaxed text-slate-600"><WithEmailLink text={text} /></p>
          </section>
        ))}
      </div>
    </article>
  )
}
