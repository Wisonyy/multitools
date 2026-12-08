import { useEffect, useRef } from 'react'
import { CircleCheck, Download, FileArchive, RotateCcw } from 'lucide-react'
import { downloadBlob } from '../../utils/download.js'
import { formatBytes } from '../../utils/files.js'
import { makeZip } from '../../utils/zip.js'

/**
 * Muestra los archivos generados con su botón de descarga.
 * Si hay varios, ofrece también descargarlos juntos en un ZIP.
 * @param {{ outputs: { name: string, data: Uint8Array, mime: string }[], zipName?: string, onReset: () => void, note?: string }} props
 */
export default function ResultPanel({ outputs, zipName = 'archivos.zip', onReset, note }) {
  const ref = useRef(null)
  const total = outputs.reduce((sum, o) => sum + o.data.length, 0)

  // Llevamos la vista al resultado al terminar
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    ref.current?.focus({ preventScroll: true })
  }, [])

  const downloadZip = () => downloadBlob(zipName, makeZip(outputs), 'application/zip')

  return (
    <section ref={ref} tabIndex={-1} className="mt-6 rounded-2xl bg-emerald-50/60 p-5 outline-none ring-1 ring-emerald-200" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold text-emerald-900">
          <CircleCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          {outputs.length === 1 ? '¡Listo! Tu archivo está preparado' : `¡Listo! ${outputs.length} archivos preparados`}
        </h2>
        <button type="button" onClick={onReset} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-white">
          <RotateCcw className="h-4 w-4" aria-hidden="true" /> Empezar de nuevo
        </button>
      </div>
      {note && <p className="mt-2 text-sm text-emerald-800">{note}</p>}

      {outputs.length > 1 && (
        <button
          type="button"
          onClick={downloadZip}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 font-semibold text-white shadow-sm hover:bg-brand-700 sm:w-auto"
        >
          <FileArchive className="h-5 w-5" aria-hidden="true" /> Descargar todo en ZIP ({formatBytes(total)})
        </button>
      )}

      <ul className={`mt-4 divide-y divide-emerald-100 overflow-auto rounded-xl bg-white ring-1 ring-emerald-100 ${outputs.length > 8 ? 'max-h-80' : ''}`}>
        {outputs.map((o) => (
          <li key={o.name} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <span className="min-w-0 truncate text-sm text-slate-700" title={o.name}>
              {o.name} <span className="text-slate-400">· {formatBytes(o.data.length)}</span>
            </span>
            <button
              type="button"
              onClick={() => downloadBlob(o.name, o.data, o.mime)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ${
                outputs.length === 1 ? 'bg-brand-600 text-white hover:bg-brand-700' : 'text-brand-700 hover:bg-brand-50'
              }`}
            >
              <Download className="h-4 w-4" aria-hidden="true" /> Descargar
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-500">Los archivos se han creado en tu navegador y no se han subido a ningún servidor.</p>
    </section>
  )
}
