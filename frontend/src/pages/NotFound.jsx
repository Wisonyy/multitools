import { Link } from 'react-router-dom'
import Seo from '../components/Seo.jsx'
import LogoMark from '../components/LogoMark.jsx'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <Seo title="Página no encontrada" noindex />
      <LogoMark variant="mono" className="mx-auto mb-6 h-16 w-16 opacity-80" />
      <p className="text-6xl font-extrabold text-brand-600">404</p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Página no encontrada</h1>
      <p className="mt-2 text-slate-500">La página que buscas no existe o ha cambiado de dirección.</p>
      <Link to="/" className="mt-6 inline-block rounded-lg bg-brand-600 px-5 py-2.5 font-medium text-white hover:bg-brand-700">
        Volver al inicio
      </Link>
    </div>
  )
}
