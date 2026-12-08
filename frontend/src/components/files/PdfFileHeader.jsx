import { FileText, X } from 'lucide-react'
import { formatBytes } from '../../utils/files.js'

/** Cabecera con el PDF elegido y un botón para cambiarlo. */
export default function PdfFileHeader({ item, onClear }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200">
      <FileText className="h-6 w-6 shrink-0 text-rose-500" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-slate-800" title={item.name}>{item.name}</p>
        <p className="text-sm text-slate-500">
          {item.pageCount} página{item.pageCount === 1 ? '' : 's'} · {formatBytes(item.size)}
        </p>
      </div>
      <button type="button" onClick={onClear} className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100">
        <X className="h-4 w-4" aria-hidden="true" /> Cambiar archivo
      </button>
    </div>
  )
}
