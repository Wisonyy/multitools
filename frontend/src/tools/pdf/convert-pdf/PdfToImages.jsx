import { useState } from 'react'
import { Image as ImageIcon } from 'lucide-react'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import PageThumb from '../../../components/files/PageThumb.jsx'
import PdfFileHeader from '../../../components/files/PdfFileHeader.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import ResultPanel from '../../../components/files/ResultPanel.jsx'
import Spinner from '../../../components/Spinner.jsx'
import Field from '../../../components/ui/Field.jsx'
import SelectField from '../../../components/ui/SelectField.jsx'
import usePdfFile from '../../../hooks/usePdfFile.js'
import { MB, baseName } from '../../../utils/files.js'
import { parseRanges } from '../../../services/pdf/pageRanges.js'
import { canvasToBytes, renderPage } from '../../../services/pdf/pdfRender.js'

const MAX_PAGES = 100
const QUALITIES = [
  { value: 72, label: 'Baja · 72 ppp (pantalla, poco peso)' },
  { value: 150, label: 'Media · 150 ppp (recomendada)' },
  { value: 300, label: 'Alta · 300 ppp (imprimir)' },
]
const FORMATS = [
  { value: 'jpeg', label: 'JPG (fotos, menos peso)' },
  { value: 'png', label: 'PNG (texto nítido, más peso)' },
]

export default function PdfToImages() {
  const { item, loading, error: loadError, load, clear } = usePdfFile()
  const [format, setFormat] = useState('jpeg')
  const [dpi, setDpi] = useState(150)
  const [which, setWhich] = useState('all')
  const [ranges, setRanges] = useState('')
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const pageCount = item?.pageCount ?? 0
  const parsed = which === 'some' && ranges.trim() ? parseRanges(ranges, pageCount) : null
  const pages =
    which === 'all' ? Array.from({ length: pageCount }, (_, i) => i) : parsed && !parsed.error ? [...new Set(parsed.groups.flat())] : []
  const tooMany = pages.length > MAX_PAGES

  const reset = () => {
    clear()
    setResult(null)
    setError('')
    setRanges('')
  }

  const run = async () => {
    setError('')
    setProgress(0)
    try {
      const mime = format === 'png' ? 'image/png' : 'image/jpeg'
      const ext = format === 'png' ? 'png' : 'jpg'
      const name = baseName(item.name)
      const digits = String(pageCount).length
      const outputs = []
      for (const [n, index] of pages.entries()) {
        setProgress(n)
        const canvas = await renderPage(item.doc, index + 1, { scale: dpi / 72 })
        const data = await canvasToBytes(canvas, mime, 0.9)
        canvas.width = canvas.height = 0 // libera memoria
        outputs.push({ name: `${name}-pagina-${String(index + 1).padStart(digits, '0')}.${ext}`, data, mime })
      }
      setResult(outputs)
    } catch (err) {
      setError(errorMessage(err, 'No se pudo convertir alguna página. Prueba con una calidad menor.'))
    } finally {
      setProgress(null)
    }
  }

  if (!item) {
    return (
      <>
        {!loading && <FileDropzone kinds={['pdf']} maxSize={100 * MB} onFiles={([f]) => load(f)} title="Elige o arrastra el PDF que quieres convertir" />}
        {loading && <Spinner label="Abriendo el PDF…" />}
        <ErrorNote className="mt-3">{loadError}</ErrorNote>
      </>
    )
  }

  if (result) return <ResultPanel outputs={result} onReset={reset} zipName={`${baseName(item.name)}-imagenes.zip`} />

  const busy = progress !== null
  return (
    <>
      <PdfFileHeader item={item} onClear={reset} />
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <SelectField label="Formato" value={format} onChange={(e) => setFormat(e.target.value)} options={FORMATS} />
        <SelectField label="Calidad" value={dpi} onChange={(e) => setDpi(Number(e.target.value))} options={QUALITIES} />
        <SelectField
          label="Páginas"
          value={which}
          onChange={(e) => setWhich(e.target.value)}
          options={[
            { value: 'all', label: `Todas (${pageCount})` },
            { value: 'some', label: 'Solo algunas' },
          ]}
        />
        {which === 'some' && (
          <Field
            label="¿Qué páginas?"
            value={ranges}
            onChange={(e) => setRanges(e.target.value)}
            placeholder="Ej. 1, 3-5"
            autoComplete="off"
            error={parsed?.error}
          />
        )}
      </div>

      <h3 className="mt-6 text-sm font-semibold text-slate-800">
        Vista previa · {pages.length ? `se crearán ${pages.length} ${pages.length === 1 ? 'imagen' : 'imágenes'}` : 'elige qué páginas convertir'}
      </h3>
      <ol className="mt-3 grid max-h-[30rem] grid-cols-3 gap-3 overflow-auto rounded-xl p-1 sm:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: pageCount }, (_, i) => {
          const included = pages.includes(i)
          return (
            <li key={i} className={`rounded-xl p-2 ring-1 transition ${included ? 'bg-brand-50/60 ring-brand-300' : 'opacity-40 ring-slate-200'}`}>
              <PageThumb doc={item.doc} pageNumber={i + 1} width={120} />
              <p className="mt-1 text-center text-[11px] text-slate-500">
                Pág. {i + 1}
                {included && <span className="font-semibold text-brand-700"> · imagen {pages.indexOf(i) + 1}</span>}
              </p>
            </li>
          )
        })}
      </ol>

      {tooMany && <ErrorNote className="mt-4">Se pueden convertir hasta {MAX_PAGES} páginas cada vez. Elige «Solo algunas» y escribe un rango.</ErrorNote>}
      <ErrorNote className="mt-4">{error}</ErrorNote>

      <div className="mt-5">
        <ProcessButton
          icon={ImageIcon}
          busy={busy}
          busyLabel={busy ? `Convirtiendo página ${progress + 1} de ${pages.length}…` : ''}
          disabled={!pages.length || tooMany}
          onClick={run}
        >
          Convertir {pages.length ? `${pages.length} página${pages.length === 1 ? '' : 's'}` : ''} a {format === 'png' ? 'PNG' : 'JPG'}
        </ProcessButton>
      </div>
    </>
  )
}
