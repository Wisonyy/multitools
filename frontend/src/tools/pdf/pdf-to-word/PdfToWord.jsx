import { useState } from 'react'
import { FileText } from 'lucide-react'
import { DOCX_MIME } from '../../../components/files/DocumentResult.jsx'
import ErrorNote from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import FileThumb from '../../../components/files/FileThumb.jsx'
import PdfFileHeader from '../../../components/files/PdfFileHeader.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import Spinner from '../../../components/Spinner.jsx'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import SelectField from '../../../components/ui/SelectField.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import useDocumentExtraction, { extractionLabel } from '../../../hooks/useDocumentExtraction.js'
import usePdfFile from '../../../hooks/usePdfFile.js'
import { buildDocx } from '../../../services/document/buildDocx.js'
import { OCR_LANGUAGES } from '../../../services/document/ocr.js'
import { countChars } from '../../../services/document/layout.js'
import { downloadBlob } from '../../../utils/download.js'
import SaveToAccount from '../../../components/account/SaveToAccount.jsx'
import { MB, baseName, formatBytes } from '../../../utils/files.js'

export default function PdfToWord() {
  const { item, loading, error: loadError, load, clear } = usePdfFile()
  const [ocr, setOcr] = useState(true)
  const [langs, setLangs] = useState('spa')
  const [images, setImages] = useState(true)
  const [pageBreaks, setPageBreaks] = useState(true)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null) // { data, info }
  const { run, cancel, progress, busy } = useDocumentExtraction()

  const reset = () => {
    cancel()
    clear()
    setResult(null)
    setError('')
  }

  const start = async () => {
    setError('')
    try {
      const model = await run({ doc: item.doc }, { ocr, langs, images })
      const imageCount = model.pages.reduce((s, p) => s + p.blocks.filter((b) => b.type === 'image').length, 0)
      if (countChars(model) === 0 && imageCount === 0) {
        setError(ocr ? 'No se ha encontrado texto en este PDF, ni siquiera con OCR.' : 'Este PDF no tiene texto (parece escaneado). Activa «Reconocer texto en páginas escaneadas».')
        return
      }
      const data = await buildDocx(model, { pageBreaks, language: langs.startsWith('eng') ? 'en-US' : 'es-ES' })
      setResult({ data, ocrPages: model.ocrPages, scannedPages: model.scannedPages, imageCount })
    } catch (err) {
      if (err?.name !== 'AbortError') setError('No se pudo convertir el PDF. Comprueba que no esté dañado.')
    }
  }

  const fileName = item ? `${baseName(item.name)}.docx` : ''

  return (
    <div>
      {!item && !loading && <FileDropzone kinds={['pdf']} maxSize={100 * MB} onFiles={([f]) => load(f)} title="Elige o arrastra el PDF que quieres convertir a Word" />}
      {loading && <Spinner label="Abriendo el PDF…" />}
      <ErrorNote className="mt-3">{loadError}</ErrorNote>

      {item && result && (
        <div className="rounded-2xl bg-emerald-50 p-5 ring-1 ring-emerald-200">
          <p className="font-semibold text-emerald-900">¡Listo! Tu documento de Word está preparado.</p>
          <ul className="mt-2 space-y-1 text-sm text-emerald-800">
            <li>{fileName} · {formatBytes(result.data.length)}</li>
            {result.imageCount > 0 && <li>Incluye {result.imageCount} imagen{result.imageCount === 1 ? '' : 'es'}.</li>}
            {result.ocrPages > 0 && <li>{result.ocrPages} página{result.ocrPages === 1 ? ' escaneada se ha' : 's escaneadas se han'} leído con OCR: revisa el texto por si hay alguna letra mal reconocida.</li>}
            {result.scannedPages > 0 && result.ocrPages === 0 && <li>{result.scannedPages} página{result.scannedPages === 1 ? '' : 's'} sin texto (escaneada{result.scannedPages === 1 ? '' : 's'}) se ha{result.scannedPages === 1 ? '' : 'n'} quedado vacía{result.scannedPages === 1 ? '' : 's'}.</li>}
          </ul>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={() => downloadBlob(fileName, result.data, DOCX_MIME)} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 font-semibold text-white shadow-sm hover:bg-brand-700">
              <FileText className="h-4 w-4" aria-hidden="true" /> Descargar Word
            </button>
            <SaveToAccount name={fileName} getFile={() => ({ data: result.data, mime: DOCX_MIME })} />
            <button type="button" onClick={reset} className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-white">
              Convertir otro PDF
            </button>
          </div>
          <p className="mt-4 text-xs text-emerald-800/80">El archivo se ha creado en tu navegador y no se ha subido a ningún servidor.</p>
        </div>
      )}

      {item && !result && (
        <>
          <PdfFileHeader item={item} onClear={reset} />
          <div className="mt-5 grid gap-5 sm:grid-cols-[140px_1fr]">
            <FileThumb source={item.bytes} kind="pdf" className="hidden sm:grid" />
            <div className="space-y-3">
              <Checkbox checked={images} onChange={setImages}>Incluir las imágenes</Checkbox>
              <Checkbox checked={pageBreaks} onChange={setPageBreaks}>Empezar cada página del PDF en una página nueva</Checkbox>
              <Checkbox checked={ocr} onChange={setOcr}>Reconocer texto en páginas escaneadas (OCR)</Checkbox>
              {ocr && <SelectField className="max-w-xs" label="Idioma del documento" options={OCR_LANGUAGES} value={langs} onChange={(e) => setLangs(e.target.value)} disabled={busy} />}
            </div>
          </div>

          <ErrorNote className="mt-4">{error}</ErrorNote>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <ProcessButton icon={FileText} busy={busy} busyLabel={extractionLabel(progress)} onClick={start}>
              Convertir a Word
            </ProcessButton>
            {busy && (
              <button type="button" onClick={cancel} className="rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-100">
                Cancelar
              </button>
            )}
          </div>
        </>
      )}

      <ToolInfo
        sections={[
          {
            title: '¿Cómo queda el Word?',
            content: (
              <p>
                Obtienes un documento editable: el texto se organiza en párrafos, los títulos se convierten en títulos de Word y
                se conservan las negritas y las imágenes. Es ideal para cartas, informes, contratos o apuntes. Los diseños
                complejos (varias columnas, tablas, textos sobre imágenes) se simplifican, así que revisa el resultado.
              </p>
            ),
          },
          {
            title: '¿Y si el PDF está escaneado?',
            content: (
              <p>
                Si una página es una imagen sin texto, la leemos con OCR (reconocimiento de texto) directamente en tu navegador.
                Tarda un poco más y puede confundir alguna letra.
              </p>
            ),
          },
          {
            title: 'Privacidad',
            content: <p>Toda la conversión se hace en tu navegador: el PDF no se sube a ningún servidor.</p>,
          },
        ]}
      />
    </div>
  )
}
