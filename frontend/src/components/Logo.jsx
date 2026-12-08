import { Link } from 'react-router-dom'
import LogoMark from './LogoMark.jsx'

/**
 * Logotipo completo (símbolo + "MultiTools" + "online"), enlazado al inicio.
 *  - variant: "light" | "dark" | "mono" (ver LogoMark).
 *  - size: "sm" (encabezado) | "md" (pie) | "lg".
 *  - showText: false para mostrar solo el símbolo.
 */
const sizes = {
  sm: { mark: 'h-9 w-9', title: 'text-xl', sub: 'text-[0.8rem]' },
  md: { mark: 'h-11 w-11', title: 'text-2xl', sub: 'text-sm' },
  lg: { mark: 'h-16 w-16', title: 'text-4xl', sub: 'text-lg' },
}

export default function Logo({ variant = 'light', size = 'sm', showText = true, className = '' }) {
  const s = sizes[size]
  const titleColor = variant === 'dark' ? 'text-white' : 'text-ink'
  const subColor = variant === 'mono' ? 'text-ink' : variant === 'dark' ? 'text-brand-300' : 'text-brand-600'

  return (
    <Link to="/" className={`flex items-center gap-2.5 ${className}`} aria-label="MultiTools Online, inicio">
      <LogoMark variant={variant} className={`${s.mark} shrink-0`} />
      {showText && (
        <span className="flex flex-col leading-none">
          <span className={`${s.title} font-extrabold tracking-tight ${titleColor}`}>MultiTools</span>
          <span className={`${s.sub} mt-0.5 font-medium tracking-wide ${subColor}`}>online</span>
        </span>
      )}
    </Link>
  )
}
