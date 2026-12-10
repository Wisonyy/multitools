import { useEffect, useRef, useState } from 'react'
import { CircleCheck, Download, Eye, FileArchive, RotateCcw } from 'lucide-react'
import usePdfDoc from '../../hooks/usePdfDoc.js'
import { downloadBlob } from '../../utils/download.js'
import { formatBytes } from '../../utils/files.js'
import { makeZip } from '../../utils/zip.js'
import FileThumb from './FileThumb.jsx'
import PageThumb from './PageThumb.jsx'
import PreviewDialog from './PreviewDialog.jsx'
import SaveToAccount from '../account/SaveToAccount.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'

const kindOf = (mime) => (mime === 'application/pdf' ? 'pdf' : mime === 'image/png' ? 'png' : 'jpeg')

/**
 * Muestra los archivos generados, con vista previa y botón de descarga.
 * - Un solo PDF: se ven todas sus páginas en orden.
 * - Varios archivos: una tarjeta por archivo (con «Ver») y descarga conjunta en ZIP.
 * @param {{
 *   outputs: { name: string, data: Uint8Array, mime: string, detail?: string }[],
 *   zipName?: string, onReset: () => void, note?: string,
 *   pageLabel?: (outputIndex: number, pageIndex: number) => string,
 *   server?: boolean, // true si el archivo se procesó en el backend (cambia el aviso de privacidad)
 * }} props
 */
export default function ResultPanel({ outputs, zipName = 'archivos.zip', onReset, note, pageLabel, server = false }) {
  const ref = useRef(null)
  const [preview, setPreview] = useState(null) // índice del archivo abierto en grande
  const total = outputs.reduce((sum, o) => sum + o.data.length, 0)
  const single = outputs.length === 1
  const { enabled: accounts } = useAuth()

  // Llevamos la vista al resultado al terminar
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    ref.current?.focus({ preventScroll: true })
  }, [])

  const download = (o) => downloadBlob(o.name, o.data, o.mime)
  const downloadZip = () => downloadBlob(zipName, makeZip(outputs), 'application/zip')

  return (
    <section ref={ref} tabIndex={-1} className="scroll-mt-24 rounded-2xl bg-emerald-50/60 p-5 outline-none ring-1 ring-emerald-200" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold text-emerald-900">
          <CircleCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          {single ? '¡Listo! Tu archivo está preparado' : `¡Listo! ${outputs.length} archivos preparados`}
        </h2>
        <button type="button" onClick={onReset} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-white">
          <RotateCcw className="h-4 w-4" aria-hidden="true" /> Empezar de nuevo
        </button>
      </div>
      {note && <p className="mt-2 text-sm text-emerald-800">{note}</p>}

      {single ? (
        <SingleResult output={outputs[0]} onDownload={() => download(outputs[0])} pageLabel={pageLabel && ((p) => pageLabel(0, p))} />
      ) : (
        <>
          <button
            type="button"
            onClick={downloadZip}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 font-semibold text-white shadow-sm hover:bg-brand-700 sm:w-auto"
          >
            <FileArchive className="h-5 w-5" aria-hidden="true" /> Descargar todo en ZIP ({formatBytes(total)})
          </button>
          <span className="mt-2 ml-0 inline-block sm:mt-4 sm:ml-3">
            <SaveToAccount name={zipName} getFile={() => ({ data: makeZip(outputs), mime: 'application/zip' })} />
          </span>
          <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {outputs.map((o, i) => (
              <li key={o.name} className="flex flex-col rounded-xl bg-white p-2 ring-1 ring-emerald-100">
                <button type="button" onClick={() => setPreview(i)} className="relative block rounded-lg" aria-label={`Ver ${o.name}`}>
                  <OrderBadge n={i + 1} />
                  <FileThumb source={o.data} kind={kindOf(o.mime)} />
                </button>
                <p className="mt-2 truncate text-xs font-medium text-slate-700" title={o.name}>{o.name}</p>
                <p className="text-xs text-slate-400">
                  {o.detail ? `${o.detail} · ` : ''}
                  {formatBytes(o.data.length)}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1">
                  <button type="button" onClick={() => setPreview(i)} className="inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100">
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Ver
                  </button>
                  <button type="button" onClick={() => download(o)} className="inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-50" aria-label={`Descargar ${o.name}`}>
                    <Download className="h-3.5 w-3.5" aria-hidden="true" /> Bajar
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </>
      )}

      <p className="mt-4 text-xs text-slate-500">
        {server
          ? 'El archivo se procesó en nuestro servidor y no se ha guardado allí: solo existe en tu navegador hasta que lo descargues.'
          : accounts
            ? 'Los archivos se han creado en tu navegador.'
            : 'Los archivos se han creado en tu navegador y no se han subido a ningún servidor.'}
        {accounts && ' Solo se guardan en el servidor si tú pulsas «Guardar en mi cuenta».'}
      </p>

      {preview !== null && (
        <PreviewDialog
          item={{ name: outputs[preview].name, kind: kindOf(outputs[preview].mime), source: outputs[preview].data }}
          onClose={() => setPreview(null)}
          pageLabel={pageLabel && ((p) => pageLabel(preview, p))}
        />
      )}
    </section>
  )
}

/** Número de orden en la esquina de una miniatura. */
export function OrderBadge({ n, className = '' }) {
  return (
    <span className={`absolute top-1.5 left-1.5 z-10 grid h-7 min-w-7 place-items-center rounded-full bg-ink px-1.5 text-xs font-bold text-white shadow ${className}`}>
      {n}
    </span>
  )
}

/** Resultado único: botón de descarga y todas las páginas (o la imagen) en orden. */
function SingleResult({ output, onDownload, pageLabel }) {
  const isPdf = output.mime === 'application/pdf'
  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-emerald-100">
        <span className="min-w-0 flex-1 truncate text-sm text-slate-700" title={output.name}>
          {output.name} <span className="text-slate-400">· {formatBytes(output.data.length)}</span>
        </span>
        <button type="button" onClick={onDownload} className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700">
          <Download className="h-4 w-4" aria-hidden="true" /> Descargar
        </button>
        <SaveToAccount name={output.name} getFile={() => ({ data: output.data, mime: output.mime })} />
      </div>
      {isPdf ? (
        <PdfResultPages data={output.data} pageLabel={pageLabel} />
      ) : (
        <div className="mx-auto mt-4 max-w-xs">
          <FileThumb source={output.data} kind={kindOf(output.mime)} />
        </div>
      )}
    </>
  )
}

function PdfResultPages({ data, pageLabel }) {
  const { doc } = usePdfDoc(data)
  if (!doc) return null
  return (
    <div className="mt-5">
      <h3 className="text-sm font-semibold text-slate-800">
        Vista previa · {doc.numPages} página{doc.numPages === 1 ? '' : 's'} en este orden
      </h3>
      <ol className="mt-3 grid max-h-[32rem] grid-cols-3 gap-3 overflow-auto rounded-xl bg-white p-3 ring-1 ring-emerald-100 sm:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: doc.numPages }, (_, i) => (
          <li key={i} className="relative">
            <OrderBadge n={i + 1} className="h-6 min-w-6 text-[11px]" />
            <PageThumb doc={doc} pageNumber={i + 1} width={130} />
            {pageLabel?.(i) && <p className="mt-1 truncate text-center text-[11px] text-slate-500" title={pageLabel(i)}>{pageLabel(i)}</p>}
          </li>
        ))}
      </ol>
    </div>
  )
}
