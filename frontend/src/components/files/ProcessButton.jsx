/** Botón principal de una herramienta de archivos, con indicador de progreso. */
export default function ProcessButton({ busy, disabled, onClick, children, busyLabel = 'Procesando…', icon: Icon }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy || disabled}
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
    >
      {busy ? (
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
      ) : (
        Icon && <Icon className="h-5 w-5" aria-hidden="true" />
      )}
      {busy ? busyLabel : children}
    </button>
  )
}
