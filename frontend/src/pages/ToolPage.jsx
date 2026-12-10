import { lazy, Suspense, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Construction } from 'lucide-react'
import Seo from '../components/Seo.jsx'
import Spinner from '../components/Spinner.jsx'
import ErrorBoundary from '../components/ErrorBoundary.jsx'
import AdSlot from '../components/AdSlot.jsx'
import ToolCard from '../components/ToolCard.jsx'
import NotFound from './NotFound.jsx'
import { getToolBySlug, getToolsByCategory } from '../data/tools.js'
import { getCategoryById } from '../data/categories.js'
import { toolDescription, toolTitle } from '../data/seo.js'

/**
 * Página genérica de herramienta. Carga el componente de la herramienta
 * solo cuando el usuario la visita (lazy loading), así la portada es ligera
 * aunque haya 50+ herramientas.
 */
export default function ToolPage() {
  const { slug } = useParams()
  const tool = getToolBySlug(slug)

  const ToolComponent = useMemo(() => (tool?.component ? lazy(tool.component) : null), [tool])

  if (!tool) return <NotFound />

  const category = getCategoryById(tool.category)
  const Icon = tool.icon
  const related = getToolsByCategory(tool.category).filter((t) => t.slug !== tool.slug).slice(0, 4)

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Seo title={toolTitle(tool)} description={toolDescription(tool)} path={`/${tool.slug}`} noindex={!ToolComponent} />

      <nav className="mb-6 text-sm text-slate-500" aria-label="Ruta de navegación">
        <Link to="/" className="hover:text-brand-600">Inicio</Link> <span aria-hidden="true">/</span>{' '}
        <Link to={`/categoria/${category.id}`} className="hover:text-brand-600">{category.name}</Link>{' '}
        <span aria-hidden="true">/</span> <span className="text-slate-700">{tool.name}</span>
      </nav>

      <header className="mb-8 text-center">
        <span className={`mx-auto grid h-16 w-16 place-items-center rounded-2xl ${category.color.bg} ${category.color.text}`}>
          <Icon className="h-8 w-8" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl">{tool.name}</h1>
        <p className="mx-auto mt-2 max-w-xl text-slate-600">{tool.description}</p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {ToolComponent ? (
          <ErrorBoundary key={tool.slug}>
            <Suspense fallback={<Spinner label="Cargando herramienta…" />}>
              <ToolComponent />
            </Suspense>
          </ErrorBoundary>
        ) : (
          <div className="py-8 text-center">
            <Construction className="mx-auto h-10 w-10 text-amber-500" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-semibold text-slate-900">Esta herramienta está en desarrollo</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              Estamos construyéndola y estará disponible muy pronto. Mientras tanto, puedes probar otras herramientas.
            </p>
            <Link to="/" className="mt-5 inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
              Ver todas las herramientas
            </Link>
          </div>
        )}
      </section>

      <AdSlot className="mt-10" label="Anuncio bajo la herramienta" />

      {related.length > 0 && (
        <section className="mt-12" aria-labelledby="titulo-relacionadas">
          <h2 id="titulo-relacionadas" className="mb-4 text-xl font-bold text-slate-900">Otras herramientas de {category.name}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((t, i) => <ToolCard key={t.slug} tool={t} index={i} />)}
          </div>
        </section>
      )}
    </div>
  )
}
