import { Search, X } from 'lucide-react'

/**
 * Campo de búsqueda reutilizable.
 * - value / onChange: texto controlado por el componente padre.
 * - onSubmit (opcional): se llama al pulsar Enter.
 * - size: 'sm' para el encabezado, 'lg' para la portada.
 */
export default function SearchBar({ value, onChange, onSubmit, size = 'lg', placeholder = 'Buscar herramientas…' }) {
  const isLarge = size === 'lg'

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit?.()
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="relative w-full">
      <label htmlFor={`buscar-${size}`} className="sr-only">Buscar herramientas</label>
      <Search
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-400 ${isLarge ? 'left-4 h-5 w-5' : 'left-3 h-4 w-4'}`}
        aria-hidden="true"
      />
      <input
        id={`buscar-${size}`}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        maxLength={80}
        className={`w-full rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 shadow-sm outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100 [&::-webkit-search-cancel-button]:hidden ${
          isLarge ? 'py-4 pr-12 pl-12 text-base' : 'py-2 pr-9 pl-9 text-sm'
        }`}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className={`absolute top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 ${isLarge ? 'right-3' : 'right-2'}`}
          aria-label="Borrar búsqueda"
        >
          <X className={isLarge ? 'h-5 w-5' : 'h-4 w-4'} />
        </button>
      )}
    </form>
  )
}
