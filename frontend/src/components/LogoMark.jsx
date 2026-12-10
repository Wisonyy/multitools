/**
 * Símbolo de MultiTools Online: cuadrícula 2×2, un cuadrito por categoría y con su color
 * (los mismos que en data/categories.js):
 *   calculadora (azul) · check de productividad (verde) · libro de educación (morado) · PDF (rojo).
 *
 * Variantes:
 *  - "light" y "dark": cuadritos de colores con iconos blancos (se ven bien en fondo claro y oscuro).
 *  - "mono":  todo en negro, para usos de un solo color.
 */
const INK = '#14161A'
const WHITE = '#FFFFFF'
export const LOGO_COLORS = {
  calculadoras: '#0284C7', // sky-600
  productividad: '#059669', // emerald-600
  educacion: '#7C3AED', // violet-600
  pdf: '#E11D48', // rose-600
}

export default function LogoMark({ variant = 'light', className = 'h-9 w-9', title }) {
  const isMono = variant === 'mono'
  const color = (key) => (isMono ? INK : LOGO_COLORS[key])
  const glyph = WHITE

  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : 'true'}
      aria-label={title}
    >
      {/* Calculadora */}
      <rect x="0" y="0" width="46" height="46" rx="12" fill={color('calculadoras')} />
      <rect x="13" y="9.5" width="20" height="27" rx="4" fill="none" stroke={glyph} strokeWidth="3.5" />
      <rect x="17" y="13.5" width="12" height="5" rx="1" fill={glyph} />
      {[18.5, 23, 27.5].map((cx) =>
        [24.5, 28.5, 32.5].map((cy) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.5" fill={glyph} />),
      )}

      {/* Check */}
      <circle cx="77" cy="23" r="23" fill={color('productividad')} />
      <path
        d="M67 23.5 L74 30.5 L87.5 16"
        fill="none"
        stroke={glyph}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Libro */}
      <rect x="0" y="54" width="46" height="46" rx="12" fill={color('educacion')} />
      <path
        d="M23 69.5 Q17 65.5 10.5 67 V87.5 Q17 86 23 89.5 Q29 86 35.5 87.5 V67 Q29 65.5 23 69.5 Z M23 69.5 V89.5"
        fill="none"
        stroke={glyph}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* PDF */}
      <rect x="54" y="54" width="46" height="46" rx="12" fill={color('pdf')} />
      <path
        d="M68.5 64 H80 L87.5 71.5 V87 Q87.5 90 84.5 90 H68.5 Q65.5 90 65.5 87 V67 Q65.5 64 68.5 64 Z M80 64 V71.5 H87.5"
        fill="none"
        stroke={glyph}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <text
        x="76.5"
        y="84.5"
        textAnchor="middle"
        fontSize="7.5"
        fontWeight="800"
        fontFamily="Arial, Helvetica, sans-serif"
        fill={glyph}
      >
        PDF
      </text>
    </svg>
  )
}
