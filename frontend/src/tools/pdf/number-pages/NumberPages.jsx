import { useState } from 'react'
import { ListOrdered } from 'lucide-react'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import LivePreview from '../../../components/files/LivePreview.jsx'
import PageScope, { resolveScope } from '../../../components/files/PageScope.jsx'
import PdfFileHeader from '../../../components/files/PdfFileHeader.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import ResultPanel from '../../../components/files/ResultPanel.jsx'
import Spinner from '../../../components/Spinner.jsx'
import Field from '../../../components/ui/Field.jsx'
import SelectField from '../../../components/ui/SelectField.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import useLivePreview from '../../../hooks/useLivePreview.js'
import usePdfFile from '../../../hooks/usePdfFile.js'
import { NUMBER_FORMATS, addPageNumbers } from '../../../services/pdf/pdfStamp.js'
import { MB, baseName } from '../../../utils/files.js'

const POSITIONS = [
  ['top-left', 'Arriba izquierda'], ['top-center', 'Arriba centro'], ['top-right', 'Arriba derecha'],
  ['bottom-left', 'Abajo izquierda'], ['bottom-center', 'Abajo centro'], ['bottom-right', 'Abajo derecha'],
]
const FORMATS = Object.keys(NUMBER_FORMATS).map((value) => ({ value, label: NUMBER_FORMATS[value](1, 10) }))
const SIZES = [
  { value: '9', label: 'Pequeño' },
  { value: '11', label: 'Normal' },
  { value: '14', label: 'Grande' },
]

export default function NumberPages() {
  const { item, loading, error: loadError, load, clear } = usePdfFile()
  const [position, setPosition] = useState('bottom-center')
  const [format, setFormat] = useState('n')
  const [size, setSize] = useState('11')
  const [start, setStart] = useState('1')
  const [scope, setScope] = useState('all')
  const [ranges, setRanges] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const target = resolveScope(scope, ranges, item?.pageCount ?? 0)
  const startNumber = Number(start)
  const startError = Number.isInteger(startNumber) && startNumber >= 0 && startNumber <= 99999 ? '' : 'Escribe un número entero (0 o más).'
  const options = { position, format, size: Number(size), start: startError ? 1 : startNumber }
  const previewPage = target.pages?.[0] ?? 0
  // En la vista previa solo hay una página, así que le pasamos el total real para que «de N» sea correcto
  const total = (target.pages?.length ?? item?.pageCount ?? 1) + options.start - 1
  const preview = useLivePreview(
    item?.bytes,
    previewPage,
    (bytes) => addPageNumbers(bytes, { ...options, label: NUMBER_FORMATS[format](options.start, total) }),
    [position, format, size, options.start, total],
  )

  const reset = () => {
    clear()
    setResult(null)
    setError('')
  }

  const run = async () => {
    setBusy(true)
    setError('')
    try {
      setResult(await addPageNumbers(item.bytes, { ...options, pages: target.pages }))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      {!item && !loading && <FileDropzone kinds={['pdf']} maxSize={100 * MB} onFiles={([f]) => load(f)} title="Elige o arrastra el PDF que quieres numerar" />}
      {loading && <Spinner label="Abriendo el PDF…" />}
      <ErrorNote className="mt-3">{loadError}</ErrorNote>

      {item && result && (
        <ResultPanel outputs={[{ name: `${baseName(item.name)}-numerado.pdf`, data: result, mime: 'application/pdf' }]} onReset={reset} />
      )}

      {item && !result && (
        <>
          <PdfFileHeader item={item} onClear={reset} />
          <div className="mt-5 grid gap-6 md:grid-cols-[1fr_260px]">
            <div className="space-y-5">
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-slate-700">Posición</legend>
                <div className="grid max-w-sm grid-cols-3 gap-2">
                  {POSITIONS.map(([value, label]) => (
                    <label
                      key={value}
                      className={`cursor-pointer rounded-lg px-2 py-2 text-center text-xs ring-1 transition ${position === value ? 'bg-brand-50 font-medium text-brand-800 ring-2 ring-brand-500' : 'bg-white text-slate-600 ring-slate-200 hover:ring-brand-300'}`}
                    >
                      <input type="radio" name="position" checked={position === value} onChange={() => setPosition(value)} className="sr-only" />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-3">
                <SelectField label="Formato" options={FORMATS} value={format} onChange={(e) => setFormat(e.target.value)} />
                <SelectField label="Tamaño" options={SIZES} value={size} onChange={(e) => setSize(e.target.value)} />
                <Field label="Empezar en" type="number" min={0} inputMode="numeric" value={start} onChange={(e) => setStart(e.target.value)} error={startError} />
              </div>
              <PageScope scope={scope} onScope={setScope} ranges={ranges} onRanges={setRanges} error={target.error} pageCount={item.pageCount} />
            </div>
            <LivePreview preview={preview} pageNumber={previewPage + 1} className="md:sticky md:top-4 md:self-start" />
          </div>

          <ErrorNote className="mt-4">{error}</ErrorNote>
          <div className="mt-5">
            <ProcessButton icon={ListOrdered} busy={busy} busyLabel="Numerando…" onClick={run} disabled={Boolean(target.error || startError)}>
              Numerar páginas
            </ProcessButton>
          </div>
        </>
      )}

      <ToolInfo
        sections={[
          {
            title: '¿Puedo no numerar la portada?',
            content: (
              <p>
                Sí. Elige «Solo algunas» y escribe, por ejemplo, «2-» para empezar en la segunda página. Con «Empezar en» decides
                qué número lleva la primera página numerada.
              </p>
            ),
          },
          {
            title: 'Páginas giradas',
            content: <p>Si alguna página está girada, el número se coloca igualmente en la posición elegida y se lee derecho.</p>,
          },
          {
            title: 'Privacidad',
            content: <p>Todo se hace en tu navegador: el PDF no se sube a ningún servidor.</p>,
          },
        ]}
      />
    </div>
  )
}
