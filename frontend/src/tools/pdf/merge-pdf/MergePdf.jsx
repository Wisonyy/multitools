import { useState } from 'react'
import { ArrowDown, ArrowUp, Combine, FileText, Trash2 } from 'lucide-react'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import ResultPanel from '../../../components/files/ResultPanel.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { MB, baseName, formatBytes, moveItem } from '../../../utils/files.js'
import { getPageCount, mergePdfs } from '../../../services/pdf/pdfOps.js'

const MAX_FILES = 20
const MAX_SIZE = 100 * MB
const MAX_TOTAL = 300 * MB

export default function MergePdf() {
  const [files, setFiles] = useState([]) // { id, file, name, size, pages, error }
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const total = files.reduce((s, f) => s + f.size, 0)
  const valid = files.filter((f) => !f.error)
  const tooBig = total > MAX_TOTAL

  // Al añadir, comprobamos cada PDF (páginas, contraseña, daños) para avisar antes de unir
  const addFiles = async (accepted) => {
    setResult(null)
    setError('')
    const pending = accepted.map((a) => ({ ...a, pages: null, error: '' }))
    setFiles((prev) => [...prev, ...pending])
    for (const item of pending) {
      let update
      try {
        const bytes = new Uint8Array(await item.file.arrayBuffer())
        update = { pages: await getPageCount(bytes, 'Este archivo') }
      } catch (err) {
        update = { error: errorMessage(err, 'No se pudo leer este archivo.') }
      }
      setFiles((prev) => prev.map((f) => (f.id === item.id ? { ...f, ...update } : f)))
    }
  }

  const move = (index, delta) => setFiles((prev) => moveItem(prev, index, index + delta))
  const remove = (id) => setFiles((prev) => prev.filter((f) => f.id !== id))

  const merge = async () => {
    setBusy(true)
    setError('')
    try {
      const sources = []
      for (const f of valid) sources.push({ bytes: new Uint8Array(await f.file.arrayBuffer()), name: f.name })
      const data = await mergePdfs(sources)
      setResult([{ name: `${baseName(valid[0].name)}-unido.pdf`, data, mime: 'application/pdf' }])
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    setFiles([])
    setResult(null)
    setError('')
  }

  const pagesTotal = valid.reduce((s, f) => s + (f.pages ?? 0), 0)
  const checking = files.some((f) => f.pages === null && !f.error)

  return (
    <div>
      {result ? (
        <ResultPanel outputs={result} onReset={reset} note={`${valid.length} archivos unidos · ${pagesTotal} páginas en total.`} />
      ) : (
        <>
          <FileDropzone
            kinds={['pdf']}
            multiple
            maxSize={MAX_SIZE}
            maxFiles={MAX_FILES}
            current={files.length}
            onFiles={addFiles}
            compact={files.length > 0}
            title={files.length ? 'Añadir más PDF' : 'Elige o arrastra los PDF que quieres unir'}
          />

          {files.length > 0 && (
            <>
              <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-semibold text-slate-900">Orden de unión</h2>
                <p className="text-sm text-slate-500">
                  {files.length} archivo{files.length === 1 ? '' : 's'} · {formatBytes(total)}
                  {pagesTotal ? ` · ${pagesTotal} páginas` : ''}
                </p>
              </div>
              <ol className="mt-3 space-y-2">
                {files.map((f, i) => (
                  <li
                    key={f.id}
                    className={`flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 ring-1 ${f.error ? 'ring-rose-200' : 'ring-slate-200'}`}
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">{i + 1}</span>
                    <FileText className={`h-5 w-5 shrink-0 ${f.error ? 'text-rose-400' : 'text-rose-500'}`} aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800" title={f.name}>{f.name}</p>
                      <p className={`text-xs ${f.error ? 'text-rose-600' : 'text-slate-500'}`}>
                        {f.error || `${formatBytes(f.size)} · ${f.pages === null ? 'comprobando…' : `${f.pages} página${f.pages === 1 ? '' : 's'}`}`}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center">
                      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label={`Subir ${f.name}`}>
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => move(i, 1)} disabled={i === files.length - 1} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label={`Bajar ${f.name}`}>
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => remove(f.id)} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600" aria-label={`Quitar ${f.name}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>

              {files.some((f) => f.error) && (
                <ErrorNote className="mt-3">Los archivos marcados en rojo no se pueden unir. Quítalos para continuar.</ErrorNote>
              )}
              {tooBig && <ErrorNote className="mt-3">Entre todos superan {formatBytes(MAX_TOTAL)}. Quita alguno para continuar.</ErrorNote>}
              <ErrorNote className="mt-3">{error}</ErrorNote>

              <div className="mt-5">
                <ProcessButton
                  icon={Combine}
                  busy={busy}
                  busyLabel="Uniendo…"
                  disabled={valid.length < 2 || valid.length !== files.length || checking || tooBig}
                  onClick={merge}
                >
                  Unir {valid.length >= 2 ? `${valid.length} PDF` : 'PDF'}
                </ProcessButton>
                {valid.length < 2 && <p className="mt-2 text-sm text-slate-500">Añade al menos 2 archivos PDF.</p>}
              </div>
            </>
          )}
        </>
      )}

      <ToolInfo
        sections={[
          {
            title: 'Cómo unir PDF',
            content: (
              <ol className="list-decimal space-y-1 pl-5">
                <li>Elige o arrastra los archivos PDF (hasta {MAX_FILES}).</li>
                <li>Ordénalos con las flechas: se unirán de arriba abajo.</li>
                <li>Pulsa «Unir PDF» y descarga el documento final.</li>
              </ol>
            ),
          },
          {
            title: 'Privacidad: tus archivos no salen de tu equipo',
            content: (
              <p>
                La unión se hace en tu propio navegador. Los PDF no se suben a ningún servidor y desaparecen al cerrar o recargar
                la página.
              </p>
            ),
          },
          {
            title: 'Limitaciones',
            content: (
              <p>
                Hasta {formatBytes(MAX_SIZE)} por archivo y {formatBytes(MAX_TOTAL)} en total. Los PDF protegidos con contraseña
                no se pueden unir: quítales la protección primero. Los enlaces y formularios internos pueden no conservarse.
              </p>
            ),
          },
        ]}
      />
    </div>
  )
}
