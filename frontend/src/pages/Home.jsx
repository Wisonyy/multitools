import { Link } from 'react-router-dom'
import { ArrowRight, ShieldCheck, Gauge, Sparkles, SearchX } from 'lucide-react'
import Seo from '../components/Seo.jsx'
import SearchBar from '../components/SearchBar.jsx'
import CategoryTabs from '../components/CategoryTabs.jsx'
import ToolGrid from '../components/ToolGrid.jsx'
import AdSlot from '../components/AdSlot.jsx'
import useToolFilters from '../hooks/useToolFilters.js'
import { categories } from '../data/categories.js'
import { tools, popularTools, getToolsByCategory } from '../data/tools.js'

const features = [
  { icon: Sparkles, title: 'Gratis y sin registro', text: 'Usa todas las herramientas sin crear una cuenta.' },
  { icon: ShieldCheck, title: 'Privacidad primero', text: 'Las calculadoras funcionan en tu navegador. Los archivos no se guardan.' },
  { icon: Gauge, title: 'Rápido en cualquier dispositivo', text: 'Diseñado para computadora, tablet y celular.' },
]

export default function Home() {
  const { query, category, results, counts, setQuery, setCategory, reset } = useToolFilters()
  const isFiltering = query !== '' || category !== 'todas'

  return (
    <>
      <Seo
        description={`${tools.length} herramientas gratuitas en línea: unir y comprimir PDF, calculadoras de edad, préstamos y porcentajes, generador de QR, contraseñas y más.`}
        path="/"
      />

      {/* ---------- Bienvenida ---------- */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--color-brand-100),_transparent_60%)]"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-3xl px-4 py-16 text-center sm:py-20">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Todas las herramientas que necesitas,{' '}
            <span className="text-brand-600">en un solo lugar</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600">
            PDF, calculadoras y utilidades de productividad. Gratis, rápidas y fáciles de usar.
          </p>
          <div className="mx-auto mt-8 max-w-xl">
            <SearchBar
              value={query}
              onChange={setQuery}
              onSubmit={() => document.getElementById('herramientas')?.scrollIntoView()}
              placeholder="¿Qué quieres hacer? Ej. unir pdf, edad, qr…"
            />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* ---------- Herramientas (con filtros) ---------- */}
        <section id="herramientas" className="scroll-mt-20 pt-10" aria-labelledby="titulo-herramientas">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="titulo-herramientas" className="text-2xl font-bold text-slate-900">
                {isFiltering ? 'Resultados' : 'Todas las herramientas'}
              </h2>
              <p className="mt-1 text-sm text-slate-500" aria-live="polite">
                {results.length === 1 ? '1 herramienta' : `${results.length} herramientas`}
                {query && <> para «{query}»</>}
              </p>
            </div>
            {isFiltering && (
              <button type="button" onClick={reset} className="self-start text-sm font-medium text-brand-600 hover:underline sm:self-auto">
                Limpiar filtros
              </button>
            )}
          </div>

          <div className="mb-6">
            <CategoryTabs active={category} onChange={setCategory} counts={counts} />
          </div>

          {results.length > 0 ? (
            <ToolGrid tools={results} />
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <SearchX className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
              <p className="mt-3 font-medium text-slate-700">No encontramos herramientas para «{query}»</p>
              <p className="mt-1 text-sm text-slate-500">Prueba con otra palabra, por ejemplo «pdf», «calcular» o «texto».</p>
              <button type="button" onClick={reset} className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
                Ver todas las herramientas
              </button>
            </div>
          )}
        </section>

        <AdSlot className="mt-12" label="Anuncio horizontal" />

        {/* ---------- Populares ---------- */}
        {!isFiltering && (
          <section className="pt-12" aria-labelledby="titulo-populares">
            <h2 id="titulo-populares" className="mb-6 text-2xl font-bold text-slate-900">Herramientas populares</h2>
            <ToolGrid tools={popularTools} />
          </section>
        )}

        {/* ---------- Categorías ---------- */}
        <section className="pt-12" aria-labelledby="titulo-categorias">
          <h2 id="titulo-categorias" className="mb-6 text-2xl font-bold text-slate-900">Explora por categoría</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c) => {
              const Icon = c.icon
              return (
                <Link
                  key={c.id}
                  to={`/categoria/${c.id}`}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <span className={`grid h-12 w-12 place-items-center rounded-xl ${c.color.solid} text-white`}>
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">{c.name}</h3>
                  <p className="mt-1 flex-1 text-sm text-slate-500">{c.description}</p>
                  <span className={`mt-4 inline-flex items-center gap-1 text-sm font-medium ${c.color.text}`}>
                    {getToolsByCategory(c.id).length} herramientas
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              )
            })}
          </div>
        </section>

        {/* ---------- Ventajas ---------- */}
        <section className="pt-12" aria-label="Ventajas">
          <div className="grid gap-6 rounded-2xl bg-ink p-8 text-white sm:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title}>
                <Icon className="h-7 w-7 text-brand-400" aria-hidden="true" />
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-slate-300">{text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
