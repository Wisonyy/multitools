import { useEffect, useMemo, useRef } from 'react'
import { X } from 'lucide-react'
import usePdfDoc from '../../hooks/usePdfDoc.js'
import PageThumb from './PageThumb.jsx'
import Spinner from '../Spinner.jsx'

/**
 * Ventana para ver un archivo en grande: todas las páginas de un PDF o una imagen.
 * Se cierra con Esc, con la X o haciendo clic fuera.
 * @param {{ item: { name: string, kind: string, source: File|Uint8Array }, onClose: () => void, pageLabel?: (i: number) => string }} props
 */
export default function PreviewDialog({ item, onClose, pageLabel }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    // Evitamos que la página de fondo se desplace mientras la ventana está abierta
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={`Vista previa de ${item.name}`}
      className="m-auto h-[90vh] w-[min(64rem,94vw)] max-w-none overflow-hidden rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-ink/60"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
          <h2 className="min-w-0 truncate font-semibold text-slate-900" title={item.name}>{item.name}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Cerrar vista previa" autoFocus>
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="flex-1 overflow-auto bg-slate-50 p-4">
          {item.kind === 'pdf' ? <PdfPages source={item.source} pageLabel={pageLabel} /> : <ImageView source={item.source} kind={item.kind} />}
        </div>
      </div>
    </dialog>
  )
}

function PdfPages({ source, pageLabel }) {
  const { doc, error } = usePdfDoc(source)
  if (error) return <p className="p-6 text-center text-sm text-rose-600">{error}</p>
  if (!doc) return <Spinner label="Preparando vista previa…" />
  return (
    <ol className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: doc.numPages }, (_, i) => (
        <li key={i}>
          <PageThumb doc={doc} pageNumber={i + 1} width={240} />
          <p className="mt-1 text-center text-xs text-slate-600">
            <span className="font-semibold">Página {i + 1}</span>
            {pageLabel?.(i) ? <span className="text-slate-500"> · {pageLabel(i)}</span> : null}
          </p>
        </li>
      ))}
    </ol>
  )
}

function ImageView({ source, kind }) {
  const url = useMemo(
    () => URL.createObjectURL(source instanceof Blob ? source : new Blob([source], { type: kind === 'png' ? 'image/png' : 'image/jpeg' })),
    [source, kind],
  )
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  return <img src={url} alt="Vista previa de la imagen" className="mx-auto max-h-full max-w-full object-contain shadow-sm" style={{ imageOrientation: 'from-image' }} />
}
