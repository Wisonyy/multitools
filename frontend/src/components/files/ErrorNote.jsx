import { TriangleAlert } from 'lucide-react'

/** Mensaje de error visible y anunciado a lectores de pantalla. */
export default function ErrorNote({ children, className = '' }) {
  if (!children) return null
  return (
    <p className={`flex items-start gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200 ${className}`} role="alert">
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {children}
    </p>
  )
}

/** Traduce cualquier error a un texto para el usuario (sin detalles técnicos). */
export function errorMessage(err, fallback = 'Algo salió mal al procesar el archivo. Inténtalo de nuevo.') {
  if (err?.name === 'PdfError' || err?.name === 'ApiError') return err.message
  if (err?.name === 'RangeError' || /memory|allocation/i.test(err?.message ?? '')) {
    return 'El archivo es demasiado grande para procesarlo en este dispositivo. Prueba con uno más pequeño.'
  }
  return fallback
}
