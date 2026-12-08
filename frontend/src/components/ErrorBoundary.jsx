import { Component } from 'react'
import { AlertTriangle, RotateCw } from 'lucide-react'

/**
 * Captura errores de los componentes hijos para que un fallo en una
 * herramienta no deje en blanco todo el sitio. Muestra un mensaje
 * comprensible y un botón para recargar la página.
 * (React solo permite hacer esto con un componente de clase.)
 */
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    // Aquí se podría enviar el error a un servicio de monitorización en el futuro
    console.error('Error capturado por ErrorBoundary:', error, info?.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="py-10 text-center" role="alert">
        <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-semibold text-slate-900">Algo ha fallado al cargar esta sección</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
          Puede deberse a una conexión inestable o a que hemos publicado una versión nueva. Recargar la página suele solucionarlo.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          <RotateCw className="h-4 w-4" aria-hidden="true" /> Recargar
        </button>
      </div>
    )
  }
}
