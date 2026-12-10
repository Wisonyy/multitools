/** Muestra la vista previa generada por useLivePreview. */
export default function LivePreview({ preview, pageNumber, className = '' }) {
  return (
    <figure className={`mx-auto w-full max-w-[300px] ${className}`}>
      <div className="relative grid aspect-[3/4] place-items-center overflow-hidden rounded-xl bg-slate-100 p-3 ring-1 ring-slate-200">
        {preview.url ? (
          <img src={preview.url} alt={`Vista previa de la página ${pageNumber}`} className={`max-h-full max-w-full bg-white shadow-sm transition-opacity ${preview.busy ? 'opacity-60' : ''}`} />
        ) : (
          !preview.error && <div className="h-3/4 w-3/5 animate-pulse rounded bg-slate-200" aria-hidden="true" />
        )}
        {preview.busy && preview.url && (
          <span className="absolute top-2 right-2 h-4 w-4 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" aria-hidden="true" />
        )}
      </div>
      <figcaption className="mt-2 text-center text-xs text-slate-500">
        {preview.error || `Vista previa · página ${pageNumber}`}
      </figcaption>
    </figure>
  )
}
