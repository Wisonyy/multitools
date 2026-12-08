import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCcw, RotateCw, Save, Trash2, Undo2 } from 'lucide-react'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import PageThumb from '../../../components/files/PageThumb.jsx'
import PdfFileHeader from '../../../components/files/PdfFileHeader.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import ResultPanel, { OrderBadge } from '../../../components/files/ResultPanel.jsx'
import Spinner from '../../../components/Spinner.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import useDragReorder from '../../../hooks/useDragReorder.js'
import usePdfFile from '../../../hooks/usePdfFile.js'
import { MB, baseName, moveItem } from '../../../utils/files.js'
import { editPdf } from '../../../services/pdf/pdfOps.js'

const initialPages = (count) => Array.from({ length: count }, (_, index) => ({ index, rotation: 0, deleted: false }))
const turn = (rotation, delta) => (rotation + delta + 360) % 360

function IconButton({ label, onClick, disabled, danger, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`rounded-lg p-1.5 text-slate-500 transition disabled:opacity-30 ${danger ? 'hover:bg-rose-50 hover:text-rose-600' : 'hover:bg-slate-100 hover:text-slate-800'}`}
    >
      {children}
    </button>
  )
}

export default function EditPdf() {
  const { item, loading, error: loadError, load, clear } = usePdfFile()
  const [pages, setPages] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  useEffect(() => {
    setPages(item ? initialPages(item.pageCount) : [])
  }, [item])

  const update = (pos, change) => setPages((prev) => prev.map((p, i) => (i === pos ? { ...p, ...change(p) } : p)))
  const rotateAll = (delta) => setPages((prev) => prev.map((p) => ({ ...p, rotation: turn(p.rotation, delta) })))

  const kept = pages.filter((p) => !p.deleted)
  const { itemProps, dragging, over } = useDragReorder((from, to) => setPages((prev) => moveItem(prev, from, to)))
  // Posición que tendrá cada página en el PDF final (las eliminadas no cuentan)
  const finalPosition = []
  let counter = 0
  for (const p of pages) finalPosition.push(p.deleted ? null : ++counter)
  const changed = pages.some((p, i) => p.deleted || p.rotation || p.index !== i)

  const reset = () => {
    clear()
    setResult(null)
    setError('')
  }

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      const data = await editPdf(item.bytes, kept)
      setResult({ outputs: [{ name: `${baseName(item.name)}-editado.pdf`, data, mime: 'application/pdf' }], kept })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      {!item && !loading && <FileDropzone kinds={['pdf']} maxSize={100 * MB} onFiles={([f]) => load(f)} />}
      {loading && <Spinner label="Abriendo el PDF…" />}
      <ErrorNote className="mt-3">{loadError}</ErrorNote>

      {item && result && (
        <ResultPanel
          outputs={result.outputs}
          onReset={reset}
          pageLabel={(_, p) => `Original: pág. ${result.kept[p].index + 1}${result.kept[p].rotation ? ` · ${result.kept[p].rotation}°` : ''}`}
          note={`El documento final tiene ${result.kept.length} página${result.kept.length === 1 ? '' : 's'}.`}
        />
      )}

      {item && !result && (
        <>
          <PdfFileHeader item={item} onClear={reset} />

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => rotateAll(-90)} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200">
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Girar todas a la izquierda
            </button>
            <button type="button" onClick={() => rotateAll(90)} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200">
              <RotateCw className="h-4 w-4" aria-hidden="true" /> Girar todas a la derecha
            </button>
            <button
              type="button"
              onClick={() => setPages(initialPages(item.pageCount))}
              disabled={!changed}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" /> Deshacer cambios
            </button>
          </div>

          <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {pages.map((p, pos) => (
              <li
                key={p.index}
                {...itemProps(pos)}
                className={`cursor-grab rounded-xl p-2 ring-1 transition active:cursor-grabbing ${p.deleted ? 'bg-rose-50/60 ring-rose-200' : over === pos && dragging !== pos ? 'bg-white ring-2 ring-brand-500' : 'bg-white ring-slate-200'} ${dragging === pos ? 'opacity-40' : ''}`}
              >
                <div className="relative">
                  {!p.deleted && <OrderBadge n={finalPosition[pos]} />}
                  <div className={p.deleted ? 'opacity-30 grayscale' : ''}>
                  <PageThumb doc={item.doc} pageNumber={p.index + 1} rotation={p.rotation} />
                  </div>
                </div>
                <p className="mt-1 text-center text-xs text-slate-500">
                  {p.deleted ? <span className="font-semibold text-rose-600">Se eliminará</span> : finalPosition[pos] === p.index + 1 ? `Página ${p.index + 1}` : <span className="font-medium text-brand-700">Era la página {p.index + 1}</span>}
                  {!p.deleted && p.rotation ? ` · ${p.rotation}°` : ''}
                </p>
                <div className="mt-1 flex items-center justify-center">
                  {p.deleted ? (
                    <button type="button" onClick={() => update(pos, () => ({ deleted: false }))} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-50">
                      <Undo2 className="h-3.5 w-3.5" aria-hidden="true" /> Recuperar
                    </button>
                  ) : (
                    <>
                      <IconButton label={`Mover página ${p.index + 1} antes`} onClick={() => setPages((prev) => moveItem(prev, pos, pos - 1))} disabled={pos === 0}>
                        <ArrowLeft className="h-4 w-4" />
                      </IconButton>
                      <IconButton label={`Girar página ${p.index + 1} a la izquierda`} onClick={() => update(pos, (x) => ({ rotation: turn(x.rotation, -90) }))}>
                        <RotateCcw className="h-4 w-4" />
                      </IconButton>
                      <IconButton label={`Girar página ${p.index + 1} a la derecha`} onClick={() => update(pos, (x) => ({ rotation: turn(x.rotation, 90) }))}>
                        <RotateCw className="h-4 w-4" />
                      </IconButton>
                      <IconButton label={`Eliminar página ${p.index + 1}`} danger onClick={() => update(pos, () => ({ deleted: true }))}>
                        <Trash2 className="h-4 w-4" />
                      </IconButton>
                      <IconButton label={`Mover página ${p.index + 1} después`} onClick={() => setPages((prev) => moveItem(prev, pos, pos + 1))} disabled={pos === pages.length - 1}>
                        <ArrowRight className="h-4 w-4" />
                      </IconButton>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ol>

          {kept.length === 0 && <ErrorNote className="mt-4">Has marcado todas las páginas para eliminar. El PDF debe conservar al menos una.</ErrorNote>}
          <ErrorNote className="mt-4">{error}</ErrorNote>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <ProcessButton icon={Save} busy={busy} busyLabel="Guardando…" disabled={!changed || kept.length === 0} onClick={save}>
              Guardar PDF
            </ProcessButton>
            {!changed && <p className="text-sm text-slate-500">Gira, mueve o elimina alguna página para continuar.</p>}
          </div>
        </>
      )}

      <ToolInfo
        sections={[
          {
            title: 'Qué puedes hacer',
            content: (
              <ul className="list-disc space-y-1 pl-5">
                <li><strong>Girar</strong> páginas escaneadas al revés o de lado, una a una o todas a la vez.</li>
                <li><strong>Reordenar</strong> arrastrando las páginas o con las flechas. El número de cada miniatura es su posición en el PDF final.</li>
                <li><strong>Eliminar</strong> páginas en blanco o que sobran (puedes recuperarlas antes de guardar).</li>
              </ul>
            ),
          },
          {
            title: '¿Puedo cambiar el texto del PDF?',
            content: (
              <p>
                Esta herramienta trabaja con páginas completas. Para modificar textos de un PDF lo más fiable es editar el
                documento original (Word, etc.) y volver a exportarlo.
              </p>
            ),
          },
          {
            title: 'Privacidad',
            content: <p>Los cambios se aplican en tu navegador. Tu PDF no se sube a ningún servidor.</p>,
          },
        ]}
      />
    </div>
  )
}
