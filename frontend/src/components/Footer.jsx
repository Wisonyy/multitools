import { Link } from 'react-router-dom'
import Logo from './Logo.jsx'
import { categories } from '../data/categories.js'
import { popularTools } from '../data/tools.js'
import { GTM_ID, openCookieSettings } from '../services/consent.js'
import { CONTACT_EMAIL } from '../data/legal.js'

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="mt-16 bg-ink text-slate-400">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-1">
          <Logo variant="dark" size="md" />
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Herramientas gratuitas en línea para trabajar con PDF, hacer cálculos, ser más productivo y estudiar.
            Tus archivos no se guardan de forma permanente.
          </p>
        </div>

        <nav aria-label="Categorías">
          <h2 className="text-sm font-semibold text-white">Categorías</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {categories.map((c) => (
              <li key={c.id}>
                <Link to={`/categoria/${c.id}`} className="text-slate-400 hover:text-white">{c.name}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Populares">
          <h2 className="text-sm font-semibold text-white">Populares</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {popularTools.slice(0, 5).map((t) => (
              <li key={t.slug}>
                <Link to={`/${t.slug}`} className="text-slate-400 hover:text-white">{t.name}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Información y legal">
          <h2 className="text-sm font-semibold text-white">Información</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/acerca-de" className="text-slate-400 hover:text-white">Acerca de</Link></li>
            <li><a href={`mailto:${CONTACT_EMAIL}`} className="text-slate-400 hover:text-white">Contacto</a></li>
            <li><Link to="/privacidad" className="text-slate-400 hover:text-white">Política de privacidad</Link></li>
            <li><Link to="/terminos" className="text-slate-400 hover:text-white">Términos de uso</Link></li>
            <li><Link to="/cookies" className="text-slate-400 hover:text-white">Política de cookies</Link></li>
            {GTM_ID && (
              <li>
                <button type="button" onClick={() => openCookieSettings()} className="text-slate-400 hover:text-white">
                  Configurar cookies
                </button>
              </li>
            )}
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-slate-500">
        © {year} MultiTools Online. Todos los derechos reservados.
      </div>
    </footer>
  )
}
