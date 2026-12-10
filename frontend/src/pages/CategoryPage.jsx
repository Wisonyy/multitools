import { Link, useParams } from 'react-router-dom'
import Seo from '../components/Seo.jsx'
import { categoryTitle } from '../data/seo.js'
import ToolGrid from '../components/ToolGrid.jsx'
import AdSlot from '../components/AdSlot.jsx'
import NotFound from './NotFound.jsx'
import { getCategoryById } from '../data/categories.js'
import { getToolsByCategory } from '../data/tools.js'

export default function CategoryPage() {
  const { categoryId } = useParams()
  const category = getCategoryById(categoryId)
  if (!category) return <NotFound />

  const Icon = category.icon
  const list = getToolsByCategory(category.id)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Seo title={categoryTitle(category)} description={category.description} path={`/categoria/${category.id}`} />

      <nav className="mb-6 text-sm text-slate-500" aria-label="Ruta de navegación">
        <Link to="/" className="hover:text-brand-600">Inicio</Link> <span aria-hidden="true">/</span>{' '}
        <span className="text-slate-700">{category.name}</span>
      </nav>

      <header className="mb-8 flex items-center gap-4">
        <span className={`grid h-14 w-14 place-items-center rounded-2xl ${category.color.solid} text-white`}>
          <Icon className="h-7 w-7" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Herramientas {category.name}</h1>
          <p className="mt-1 text-slate-500">{category.description}</p>
        </div>
      </header>

      <ToolGrid tools={list} />
      <AdSlot className="mt-12" label="Anuncio horizontal" />
    </div>
  )
}
