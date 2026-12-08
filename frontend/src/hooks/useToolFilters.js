import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { tools } from '../data/tools.js'
import { categories } from '../data/categories.js'
import { filterTools } from '../utils/search.js'

const VALID = new Set(['todas', ...categories.map((c) => c.id)])

/**
 * Guarda la búsqueda y la categoría en la URL (?q=...&categoria=...).
 * Así se pueden compartir enlaces y el botón "Atrás" funciona bien.
 */
export default function useToolFilters() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') || ''
  const rawCategory = params.get('categoria') || 'todas'
  const category = VALID.has(rawCategory) ? rawCategory : 'todas'

  const update = (changes) => {
    // Usamos la forma funcional para partir siempre de la URL más reciente
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        Object.entries(changes).forEach(([key, value]) => {
          if (!value || value === 'todas') next.delete(key)
          else next.set(key, value)
        })
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }

  const results = useMemo(() => filterTools(tools, { query, category }), [query, category])

  // Número de resultados por categoría para el texto buscado
  const counts = useMemo(() => {
    const byQuery = filterTools(tools, { query })
    const c = { todas: byQuery.length }
    categories.forEach((cat) => {
      c[cat.id] = byQuery.filter((t) => t.category === cat.id).length
    })
    return c
  }, [query])

  return {
    query,
    category,
    results,
    counts,
    setQuery: (q) => update({ q }),
    setCategory: (categoria) => update({ categoria }),
    reset: () => setParams({}, { replace: true }),
  }
}
