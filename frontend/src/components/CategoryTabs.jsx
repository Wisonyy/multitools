import { LayoutGrid } from 'lucide-react'
import { categories } from '../data/categories.js'

/**
 * Pestañas para filtrar por categoría. "todas" muestra todo.
 * counts: { todas: n, pdf: n, ... } para mostrar cuántas herramientas hay.
 */
export default function CategoryTabs({ active, onChange, counts = {} }) {
  const tabs = [{ id: 'todas', name: 'Todas', icon: LayoutGrid }, ...categories]

  return (
    <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist" aria-label="Categorías">
      {tabs.map(({ id, name, icon: Icon }) => {
        const isActive = active === id
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(id)}
            className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              isActive
                ? 'border-ink bg-ink text-white shadow-sm'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {name}
            {counts[id] !== undefined && (
              <span className={`rounded-full px-1.5 text-xs ${isActive ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>
                {counts[id]}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
