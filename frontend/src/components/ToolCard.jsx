import { Link } from 'react-router-dom'
import { getCategoryById } from '../data/categories.js'

/** Tarjeta de una herramienta. Toda la tarjeta es un enlace a su página. */
export default function ToolCard({ tool, index = 0 }) {
  const category = getCategoryById(tool.category)
  const Icon = tool.icon
  const available = Boolean(tool.component)

  return (
    <Link
      to={`/${tool.slug}`}
      className="group animate-fade-up relative flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-200"
      style={{ animationDelay: `${Math.min(index, 12) * 30}ms` }}
    >
      <span className={`mb-4 grid h-12 w-12 place-items-center rounded-xl ${category.color.bg} ${category.color.text}`}>
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="font-semibold text-slate-900 group-hover:text-brand-700">{tool.name}</h3>
      <p className="mt-1 text-sm leading-relaxed text-slate-500">{tool.description}</p>
      {!available && (
        <span className="mt-3 self-start rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200">
          Próximamente
        </span>
      )}
    </Link>
  )
}
