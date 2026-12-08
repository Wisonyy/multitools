import { useState } from 'react'
import { ArrowRight, Combine } from 'lucide-react'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import FileThumb from '../../../components/files/FileThumb.jsx'
import PreviewDialog from '../../../components/files/PreviewDialog.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import ResultPanel from '../../../components/files/ResultPanel.jsx'
import SortableCard from '../../../components/files/SortableCard.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import useDragReorder from '../../../hooks/useDragReorder.js'
import { MB, baseName, formatBytes, moveItem } from '../../../utils/files.js'
import { getPageCount, mergePdfs } from '../../../services/pdf/pdfOps.js'

const MAX_FILES = 20
const MAX_SIZE = 100 * MB
const MAX_TOTAL = 300 * MB

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export default function MergePdf() {
  const [files, setFiles] = useState([]) // { id, file, name, size, pages, error }
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null) // { outputs, sources: [{ name, pages }] }
  const [preview, setPreview] = useState(null)

  const move = (from, to) => setFiles((prev) => moveItem(prev, from, to))
  const { itemProps, dragging, over } = useDragReorder(move)

  const total = files.reduce((s, f) => s + f.size, 0)
  const valid = files.filter((f) => !f.error)
  const tooBig = total > MAX_TOTAL
  const checking = files.some((f) => f.pages === null && !f.error)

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

  const remove = (id) => setFiles((prev) => prev.filter((f) => f.id !== id))

  const merge = async () => {
    setBusy(true)
    setError('')
    try {
      const sources = []
      for (const f of valid) sources.push({ bytes: new Uint8Array(await f.file.arrayBuffer()), name: f.name })
      const data = await mergePdfs(sources)
      setResult({
        outputs: [{ name: `${baseName(valid[0].name)}-unido.pdf`, data, mime: 'application/pdf' }],
        sources: valid.map((f) => ({ name: f.name, pages: f.pages })),
      })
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

  // Para cada página del resultado: de qué archivo viene y qué página era
  const pageOrigin = (pageIndex) => {
    let offset = 0
    for (const [i, s] of result.sources.entries()) {
      if (pageIndex < offset + s.pages) return `${i + 1}. ${s.name} · p. ${pageIndex - offset + 1}`
      offset += s.pages
    }
    return ''
  }

  // Páginas que ocupará cada archivo dentro del PDF final
  let cursor = 0
  const ranges = files.map((f) => {
    if (f.error || f.pages === null) return null
    const range = [cursor + 1, cursor + f.pages]
    cursor += f.pages
    return range
  })
  const pagesTotal = cursor

  return (
    <div>
      {result ? (
        <>
          <ResultPanel
            outputs={result.outputs}
            onReset={reset}
            pageLabel={(_, p) => pageOrigin(p)}
            note={`${plural(result.sources.length, 'archivo')} unidos en este orden: ${result.sources.map((s, i) => `${i + 1}. ${s.name}`).join(' → ')}`}
          />
          <button type="button" onClick={() => setResult(null)} className="mt-3 text-sm font-medium text-brand-700 hover:underline">
            ← Volver a ordenar los archivos
          </button>
        </>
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
                  {plural(files.length, 'archivo')} · {formatBytes(total)}
                  {pagesTotal ? ` · ${plural(pagesTotal, 'página')}` : ''}
                </p>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                El número indica la posición: el 1 irá primero. Arrastra las tarjetas o usa las flechas para cambiar el orden.
              </p>

              <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {files.map((f, i) => (
                  <SortableCard
                    key={f.id}
                    position={i}
                    total={files.length}
                    name={f.name}
                    error={f.error}
                    thumb={<FileThumb source={f.file} kind="pdf" />}
                    onPreview={() => setPreview(f)}
                    onMove={(delta) => move(i, i + delta)}
                    onRemove={() => remove(f.id)}
                    dragProps={itemProps(i)}
                    isDragging={dragging === i}
                    isOver={over === i && dragging !== i}
                  >
                    {f.pages === null ? (
                      'Comprobando…'
                    ) : (
                      <>
                        {plural(f.pages, 'página')} · {formatBytes(f.size)}
                        {ranges[i] && valid.length > 1 && (
                          <span className="block font-medium text-brand-700">
                            {ranges[i][0] === ranges[i][1] ? `Pág. ${ranges[i][0]}` : `Págs. ${ranges[i][0]}–${ranges[i][1]}`} del final
                          </span>
                        )}
                      </>
                    )}
                  </SortableCard>
                ))}
              </ol>

              {valid.length > 1 && (
                <p className="mt-4 flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
                  <strong className="text-slate-800">Resultado:</strong>
                  {valid.map((f, i) => (
                    <span key={f.id} className="inline-flex items-center gap-1.5">
                      {i > 0 && <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-label="y después" />}
                      <span className="max-w-[12rem] truncate" title={f.name}>
                        {i + 1}. {f.name}
                      </span>
                    </span>
                  ))}
                </p>
              )}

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

      {preview && <PreviewDialog item={{ name: preview.name, kind: 'pdf', source: preview.file }} onClose={() => setPreview(null)} />}

      <ToolInfo
        sections={[
          {
            title: 'Cómo unir PDF',
            content: (
              <ol className="list-decimal space-y-1 pl-5">
                <li>Elige o arrastra los archivos PDF (hasta {MAX_FILES}).</li>
                <li>Revisa las miniaturas y ordénalos: el número 1 irá primero. Pulsa una miniatura para ver todas sus páginas.</li>
                <li>Pulsa «Unir PDF», revisa la vista previa del resultado y descárgalo.</li>
              </ol>
            ),
          },
          {
            title: 'Privacidad: tus archivos no salen de tu equipo',
            content: (
              <p>
                La unión y las vistas previas se hacen en tu propio navegador. Los PDF no se suben a ningún servidor y
                desaparecen al cerrar o recargar la página.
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
