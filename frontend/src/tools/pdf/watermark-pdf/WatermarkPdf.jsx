import { useState } from 'react'
import { Stamp } from 'lucide-react'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import LivePreview from '../../../components/files/LivePreview.jsx'
import PageScope, { resolveScope } from '../../../components/files/PageScope.jsx'
import PdfFileHeader from '../../../components/files/PdfFileHeader.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import ResultPanel from '../../../components/files/ResultPanel.jsx'
import Spinner from '../../../components/Spinner.jsx'
import Field from '../../../components/ui/Field.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import useLivePreview from '../../../hooks/useLivePreview.js'
import usePdfFile from '../../../hooks/usePdfFile.js'
import { addTextWatermark } from '../../../services/pdf/pdfStamp.js'
import { MB, baseName } from '../../../utils/files.js'

const COLORS = [
  { value: '#dc2626', label: 'Rojo' },
  { value: '#64748b', label: 'Gris' },
  { value: '#1d4ed8', label: 'Azul' },
  { value: '#000000', label: 'Negro' },
]
const ANGLES = [
  { value: 0, label: 'Horizontal' },
  { value: 45, label: 'Diagonal' },
  { value: 90, label: 'Vertical' },
]
const LAYOUTS = [
  { value: 'center', label: 'Una vez, centrada' },
  { value: 'mosaic', label: 'Repetida (mosaico)' },
]

function Choice({ name, options, value, onChange, legend }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-slate-700">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm ring-1 transition ${value === o.value ? 'bg-brand-50 font-medium text-brand-800 ring-2 ring-brand-500' : 'bg-white text-slate-600 ring-slate-200 hover:ring-brand-300'}`}
          >
            <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.swatch && <span className="mr-1.5 inline-block h-3 w-3 rounded-full align-[-1px]" style={{ background: o.value }} aria-hidden="true" />}
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default function WatermarkPdf() {
  const { item, loading, error: loadError, load, clear } = usePdfFile()
  const [text, setText] = useState('CONFIDENCIAL')
  const [size, setSize] = useState(60)
  const [color, setColor] = useState(COLORS[0].value)
  const [opacity, setOpacity] = useState(25)
  const [angle, setAngle] = useState(45)
  const [layout, setLayout] = useState('center')
  const [scope, setScope] = useState('all')
  const [ranges, setRanges] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const target = resolveScope(scope, ranges, item?.pageCount ?? 0)
  const options = { text, size, color, opacity: opacity / 100, angle, layout }
  const previewPage = target.pages?.[0] ?? 0
  const preview = useLivePreview(item?.bytes, previewPage, (bytes) => addTextWatermark(bytes, options), [text, size, color, opacity, angle, layout])

  const reset = () => {
    clear()
    setResult(null)
    setError('')
  }

  const run = async () => {
    setBusy(true)
    setError('')
    try {
      const data = await addTextWatermark(item.bytes, { ...options, pages: target.pages })
      setResult(data)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      {!item && !loading && <FileDropzone kinds={['pdf']} maxSize={100 * MB} onFiles={([f]) => load(f)} title="Elige o arrastra el PDF al que quieres poner marca de agua" />}
      {loading && <Spinner label="Abriendo el PDF…" />}
      <ErrorNote className="mt-3">{loadError}</ErrorNote>

      {item && result && (
        <ResultPanel outputs={[{ name: `${baseName(item.name)}-marca-de-agua.pdf`, data: result, mime: 'application/pdf' }]} onReset={reset} />
      )}

      {item && !result && (
        <>
          <PdfFileHeader item={item} onClear={reset} />
          <div className="mt-5 grid gap-6 md:grid-cols-[1fr_260px]">
            <div className="space-y-5">
              <Field label="Texto de la marca de agua" value={text} onChange={(e) => setText(e.target.value)} maxLength={80} autoComplete="off" />
              <Choice name="color" legend="Color" options={COLORS.map((c) => ({ ...c, swatch: true }))} value={color} onChange={setColor} />
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block text-sm font-medium text-slate-700">
                  Tamaño: {size} pt
                  <input type="range" min={16} max={140} value={size} onChange={(e) => setSize(Number(e.target.value))} className="mt-2 w-full accent-brand-600" />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Transparencia: {100 - opacity} %
                  <input type="range" min={5} max={100} step={5} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="mt-2 w-full accent-brand-600" />
                </label>
              </div>
              <Choice name="angle" legend="Orientación" options={ANGLES} value={angle} onChange={setAngle} />
              <Choice name="layout" legend="Colocación" options={LAYOUTS} value={layout} onChange={setLayout} />
              <PageScope scope={scope} onScope={setScope} ranges={ranges} onRanges={setRanges} error={target.error} pageCount={item.pageCount} />
            </div>
            <LivePreview preview={preview} pageNumber={previewPage + 1} className="md:sticky md:top-4 md:self-start" />
          </div>

          <ErrorNote className="mt-4">{error}</ErrorNote>
          <div className="mt-5">
            <ProcessButton icon={Stamp} busy={busy} busyLabel="Añadiendo marca de agua…" onClick={run} disabled={!text.trim() || Boolean(target.error)}>
              Añadir marca de agua
            </ProcessButton>
          </div>
        </>
      )}

      <ToolInfo
        sections={[
          {
            title: '¿Para qué sirve una marca de agua?',
            content: (
              <p>
                Deja claro que un documento es un borrador, una copia o información confidencial, y dificulta que se reutilice
                sin permiso. La vista previa muestra exactamente cómo quedará.
              </p>
            ),
          },
          {
            title: '¿Se puede quitar después?',
            content: (
              <p>
                La marca se añade como texto encima de cada página. Dificulta el uso indebido, pero con programas de edición de
                PDF avanzados se podría eliminar: no la uses como única protección para documentos muy sensibles.
              </p>
            ),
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
