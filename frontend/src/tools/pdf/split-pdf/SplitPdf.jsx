import { useMemo, useState } from 'react'
import { Check, Scissors } from 'lucide-react'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import PageThumb from '../../../components/files/PageThumb.jsx'
import PdfFileHeader from '../../../components/files/PdfFileHeader.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import ResultPanel from '../../../components/files/ResultPanel.jsx'
import Spinner from '../../../components/Spinner.jsx'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import Field from '../../../components/ui/Field.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import usePdfFile from '../../../hooks/usePdfFile.js'
import { MB, baseName } from '../../../utils/files.js'
import { chunkPages, describePages, parseRanges } from '../../../services/pdf/pageRanges.js'
import { extractPages, splitPdf } from '../../../services/pdf/pdfOps.js'

const MODES = [
  { id: 'ranges', label: 'Por rangos' },
  { id: 'every', label: 'Cada X páginas' },
  { id: 'select', label: 'Elegir páginas' },
]

export default function SplitPdf() {
  const { item, loading, error: loadError, load, clear } = usePdfFile()
  const [mode, setMode] = useState('ranges')
  const [ranges, setRanges] = useState('')
  const [mergeRanges, setMergeRanges] = useState(false)
  const [every, setEvery] = useState('1')
  const [selected, setSelected] = useState(() => new Set())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const pageCount = item?.pageCount ?? 0

  // Calculamos qué archivos saldrán según el modo elegido
  const plan = useMemo(() => {
    if (!item) return { groups: [], error: null }
    if (mode === 'ranges') {
      if (!ranges.trim()) return { groups: [], error: null }
      const parsed = parseRanges(ranges, pageCount)
      if (parsed.error) return parsed
      return { groups: mergeRanges ? [parsed.groups.flat()] : parsed.groups, error: null }
    }
    if (mode === 'every') {
      const n = Number(every)
      if (!Number.isInteger(n) || n < 1) return { groups: [], error: 'Escribe un número entero de 1 o más.' }
      if (n >= pageCount) return { groups: [], error: `El documento tiene ${pageCount} páginas: elige un número menor.` }
      return { groups: chunkPages(pageCount, n), error: null }
    }
    const pages = [...selected].sort((a, b) => a - b)
    return { groups: pages.length ? [pages] : [], error: null }
  }, [item, mode, ranges, mergeRanges, every, selected, pageCount])

  const toggle = (index) =>
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(index) ? next.delete(index) : next.add(index)
      return next
    })

  const reset = () => {
    clear()
    setResult(null)
    setError('')
    setSelected(new Set())
    setRanges('')
  }

  const run = async () => {
    setBusy(true)
    setError('')
    try {
      const name = baseName(item.name)
      const outputs = []
      if (plan.groups.length === 1) {
        const data = await extractPages(item.bytes, plan.groups[0])
        outputs.push({ name: `${name}-paginas-${describePages(plan.groups[0]).replace(/, /g, '_')}.pdf`, data })
      } else {
        const parts = await splitPdf(item.bytes, plan.groups)
        parts.forEach((data, i) => {
          const label = describePages(plan.groups[i]).replace(/, /g, '_')
          outputs.push({ name: `${name}-${String(i + 1).padStart(2, '0')}-paginas-${label}.pdf`, data })
        })
      }
      const groups = plan.groups
      setResult({
        outputs: outputs.map((o, i) => {
          const n = groups[i].length
          return { ...o, mime: 'application/pdf', detail: n === 1 ? `Pág. ${groups[i][0] + 1}` : `${n} págs. (${describePages(groups[i])})` }
        }),
        groups,
      })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const outputCount = plan.groups.length

  return (
    <div>
      {!item && !loading && <FileDropzone kinds={['pdf']} maxSize={100 * MB} onFiles={([f]) => load(f)} />}
      {loading && <Spinner label="Abriendo el PDF…" />}
      <ErrorNote className="mt-3">{loadError}</ErrorNote>

      {item && result && (
        <ResultPanel
          outputs={result.outputs}
          onReset={reset}
          zipName={`${baseName(item.name)}-dividido.zip`}
          pageLabel={(o, p) => `Original: pág. ${result.groups[o][p] + 1}`}
        />
      )}

      {item && !result && (
        <>
          <PdfFileHeader item={item} onClear={reset} />

          <div role="tablist" aria-label="Forma de dividir" className="mt-5 grid grid-cols-3 gap-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={mode === m.id}
                onClick={() => setMode(m.id)}
                className={`rounded-xl px-3 py-2.5 text-sm font-medium transition ${mode === m.id ? 'bg-ink text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="mt-5">
            {mode === 'ranges' && (
              <>
                <Field
                  label="Páginas o rangos"
                  value={ranges}
                  onChange={(e) => setRanges(e.target.value)}
                  placeholder={`Ej. 1-3, 5, 8-${pageCount}`}
                  autoComplete="off"
                  error={plan.error}
                  hint="Cada rango separado por comas será un PDF distinto. «8-» significa de la 8 al final."
                />
                <Checkbox checked={mergeRanges} onChange={setMergeRanges} className="mt-3">
                  Juntar todos los rangos en un solo PDF
                </Checkbox>
              </>
            )}
            {mode === 'every' && (
              <Field
                label="Páginas por archivo"
                type="number"
                min={1}
                max={pageCount}
                inputMode="numeric"
                value={every}
                onChange={(e) => setEvery(e.target.value)}
                error={plan.error}
                hint="Con 1, cada página se guarda como un PDF independiente."
              />
            )}
            {mode === 'select' && (
              <p className="text-sm text-slate-600">
                Toca las páginas que quieres extraer.{' '}
                {selected.size > 0 && (
                  <>
                    <strong>{selected.size}</strong> seleccionada{selected.size === 1 ? '' : 's'} ·{' '}
                    <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => setSelected(new Set())}>
                      quitar selección
                    </button>
                  </>
                )}
                {selected.size === 0 && (
                  <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => setSelected(new Set(Array.from({ length: pageCount }, (_, i) => i)))}>
                    Seleccionar todas
                  </button>
                )}
              </p>
            )}
          </div>

          <ul className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: pageCount }, (_, i) => {
              const isSelected = selected.has(i)
              const groupIndex = mode === 'select' ? -1 : plan.groups.findIndex((g) => g.includes(i))
              const content = (
                <>
                  <PageThumb doc={item.doc} pageNumber={i + 1} />
                  <span className="mt-1 block text-center text-xs text-slate-500">
                    {i + 1}
                    {groupIndex >= 0 && outputCount > 1 && <span className="ml-1 font-semibold text-brand-700">· archivo {groupIndex + 1}</span>}
                  </span>
                </>
              )
              return (
                <li key={i}>
                  {mode === 'select' ? (
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggle(i)}
                      className={`relative w-full rounded-xl p-2 transition ${isSelected ? 'bg-brand-50 ring-2 ring-brand-500' : 'ring-1 ring-slate-200 hover:ring-brand-300'}`}
                    >
                      {isSelected && (
                        <span className="absolute top-1 right-1 z-10 grid h-6 w-6 place-items-center rounded-full bg-brand-600 text-white">
                          <Check className="h-4 w-4" aria-hidden="true" />
                        </span>
                      )}
                      {content}
                    </button>
                  ) : (
                    <div className={`rounded-xl p-2 ring-1 ${groupIndex >= 0 ? 'bg-brand-50/60 ring-brand-200' : 'ring-slate-200'}`}>{content}</div>
                  )}
                </li>
              )
            })}
          </ul>

          <ErrorNote className="mt-4">{error}</ErrorNote>
          <div className="mt-5">
            <ProcessButton icon={Scissors} busy={busy} busyLabel="Dividiendo…" disabled={!outputCount || Boolean(plan.error)} onClick={run}>
              {outputCount > 1 ? `Dividir en ${outputCount} PDF` : outputCount === 1 ? 'Extraer páginas' : 'Dividir PDF'}
            </ProcessButton>
          </div>
        </>
      )}

      <ToolInfo
        sections={[
          {
            title: 'Formas de dividir un PDF',
            content: (
              <ul className="list-disc space-y-1 pl-5">
                <li><strong>Por rangos:</strong> escribe, por ejemplo, «1-3, 4-10» para obtener dos archivos.</li>
                <li><strong>Cada X páginas:</strong> corta el documento en bloques iguales (con 1, una página por archivo).</li>
                <li><strong>Elegir páginas:</strong> marca las páginas que quieras y se guardan juntas en un PDF nuevo.</li>
              </ul>
            ),
          },
          {
            title: 'Descarga',
            content: <p>Si se generan varios archivos puedes descargarlos uno a uno o todos juntos en un ZIP.</p>,
          },
          {
            title: 'Privacidad',
            content: <p>El PDF se procesa en tu navegador. No se sube a ningún servidor y nada se guarda al cerrar la página.</p>,
          },
        ]}
      />
    </div>
  )
}
