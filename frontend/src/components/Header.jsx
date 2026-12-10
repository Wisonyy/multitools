import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { CircleUser, Menu, X } from 'lucide-react'
import Logo from './Logo.jsx'
import SearchBar from './SearchBar.jsx'
import { categories } from '../data/categories.js'
import { useAuth } from '../hooks/useAuth.jsx'

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`

export default function Header() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const { enabled, user } = useAuth()
  const accountLabel = user ? 'Mis archivos' : 'Iniciar sesión'

  // La búsqueda del encabezado lleva a la página principal con el texto en la URL
  const handleSubmit = () => {
    const q = query.trim()
    navigate(q ? `/?q=${encodeURIComponent(q)}#herramientas` : '/#herramientas')
    setQuery('')
    setOpen(false)
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Logo />

        <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Principal">
          <NavLink to="/" end className={linkClass}>Inicio</NavLink>
          {categories.map((c) => (
            <NavLink key={c.id} to={`/categoria/${c.id}`} className={linkClass}>
              {c.name}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto hidden w-64 lg:block">
          <SearchBar value={query} onChange={setQuery} onSubmit={handleSubmit} size="sm" />
        </div>

        {enabled && (
          <NavLink
            to="/cuenta"
            className={({ isActive }) => `ml-auto inline-flex shrink-0 items-center gap-1.5 lg:ml-0 ${linkClass({ isActive })}`}
            title={user?.email ?? accountLabel}
            aria-label={accountLabel}
          >
            <CircleUser className="h-6 w-6 md:h-5 md:w-5" aria-hidden="true" />
            <span className="hidden md:inline">{accountLabel}</span>
          </NavLink>
        )}

        <button
          type="button"
          className={`${enabled ? '' : 'ml-auto '}rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden`}
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="menu-movil"
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div id="menu-movil" className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <SearchBar value={query} onChange={setQuery} onSubmit={handleSubmit} size="sm" />
          <nav className="mt-3 flex flex-col gap-1" aria-label="Móvil">
            <NavLink to="/" end className={linkClass} onClick={() => setOpen(false)}>Inicio</NavLink>
            {categories.map((c) => (
              <NavLink key={c.id} to={`/categoria/${c.id}`} className={linkClass} onClick={() => setOpen(false)}>
                {c.name}
              </NavLink>
            ))}
            {enabled && (
              <NavLink to="/cuenta" className={linkClass} onClick={() => setOpen(false)}>
                {accountLabel}
              </NavLink>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
