import { useEffect, useState } from 'react'
import { ScanText, X } from 'lucide-react'
import DocumentResult from '../../../components/files/DocumentResult.jsx'
import ErrorNote from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import PageScope, { resolveScope } from '../../../components/files/PageScope.jsx'
import PdfFileHeader from '../../../components/files/PdfFileHeader.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import Spinner from '../../../components/Spinner.jsx'
import SelectField from '../../../components/ui/SelectField.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import useDocumentExtraction, { extractionLabel } from '../../../hooks/useDocumentExtraction.js'
import usePdfFile from '../../../hooks/usePdfFile.js'
import { OCR_LANGUAGES } from '../../../services/document/ocr.js'
import { countChars } from '../../../services/document/layout.js'
import { MB, baseName, formatBytes } from '../../../utils/files.js'

export default function OcrPdf() {
  const pdf = usePdfFile()
  const [image, setImage] = useState(null) // { file, name, size, url }
  const [langs, setLangs] = useState('spa')
  const [scope, setScope] = useState('all') // todas, una página o varias
  const [single, setSingle] = useState('1')
  const [ranges, setRanges] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const { run, cancel, progress, busy } = useDocumentExtraction()

  useEffect(() => () => image && URL.revokeObjectURL(image.url), [image])

  const pick = ([f]) => {
    setError('')
    if (f.kind === 'pdf') pdf.load(f)
    else setImage({ file: f.file, name: f.name, size: f.size, url: URL.createObjectURL(f.file) })
  }

  const reset = () => {
    cancel()
    pdf.clear()
    setImage(null)
    setResult(null)
    setError('')
    setScope('all')
    setSingle('1')
    setRanges('')
  }

  const pageCount = pdf.item?.pageCount ?? 0
  const target = resolveScope(scope, ranges, pageCount, single)

  const start = async () => {
    setError('')
    try {
      const model = await run(image ? { image: image.file } : { doc: pdf.item.doc }, { langs, images: false, pages: target.pages })
      if (countChars(model) === 0) setError('No se ha reconocido texto. Comprueba que la imagen se vea nítida y derecha, y que el idioma sea el correcto.')
      else setResult(model)
    } catch (err) {
      if (err?.name !== 'AbortError') setError('No se pudo reconocer el texto. Si el archivo es muy grande, prueba con menos páginas.')
    }
  }

  const name = image?.name ?? pdf.item?.name ?? ''
  const hasFile = Boolean(image || pdf.item)
  const note = result
    ? result.ocrPages === 0
      ? 'Este PDF ya tenía texto, así que lo hemos extraído directamente sin OCR (es más exacto).'
      : `Texto reconocido en ${result.ocrPages} página${result.ocrPages === 1 ? '' : 's'}. Revísalo: el OCR puede confundir alguna letra.`
    : ''

  return (
    <div>
      {!hasFile && !pdf.loading && (
        <FileDropzone kinds={['pdf', 'jpeg', 'png']} maxSize={100 * MB} onFiles={pick} title="Elige o arrastra un PDF escaneado o una foto de un documento" />
      )}
      {pdf.loading && <Spinner label="Abriendo el PDF…" />}
      <ErrorNote className="mt-3">{pdf.error}</ErrorNote>

      {hasFile && (
        <>
          {pdf.item ? (
            <PdfFileHeader item={pdf.item} onClear={reset} />
          ) : (
            <div className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200">
              <img src={image.url} alt="" className="h-12 w-12 rounded object-cover ring-1 ring-slate-200" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-800" title={image.name}>{image.name}</p>
                <p className="text-sm text-slate-500">Imagen · {formatBytes(image.size)}</p>
              </div>
              <button type="button" onClick={reset} className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100">
                <X className="h-4 w-4" aria-hidden="true" /> Cambiar archivo
              </button>
            </div>
          )}

          {result ? (
            <DocumentResult model={result} fileBase={`${baseName(name)}-ocr`} onReset={reset} note={note} />
          ) : (
            <>
              <SelectField className="mt-5 max-w-xs" label="Idioma del documento" options={OCR_LANGUAGES} value={langs} onChange={(e) => setLangs(e.target.value)} disabled={busy} />
              {pageCount > 1 && (
                <div className="mt-5">
                  <PageScope
                    scope={scope}
                    onScope={setScope}
                    ranges={ranges}
                    onRanges={setRanges}
                    single={single}
                    onSingle={setSingle}
                    doc={pdf.item.doc}
                    error={target.error}
                    pageCount={pageCount}
                    disabled={busy}
                  />
                </div>
              )}
              <ErrorNote className="mt-4">{error}</ErrorNote>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <ProcessButton icon={ScanText} busy={busy} busyLabel={extractionLabel(progress)} onClick={start} disabled={Boolean(pdf.item && target.error)}>
                  Reconocer texto
                </ProcessButton>
                {busy && (
                  <button type="button" onClick={cancel} className="rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-100">
                    Cancelar
                  </button>
                )}
              </div>
              {busy && <p className="mt-3 text-sm text-slate-500">La primera vez se preparan los datos del idioma (unos segundos). Cada página tarda entre 5 y 20 segundos según tu dispositivo.</p>}
            </>
          )}
        </>
      )}

      <ToolInfo
        sections={[
          {
            title: '¿Qué es el OCR?',
            content: (
              <p>
                El reconocimiento óptico de caracteres (OCR) «lee» las letras de una imagen y las convierte en texto que puedes
                copiar, buscar o editar. Sirve para documentos escaneados, fotos de apuntes, facturas o carteles.
              </p>
            ),
          },
          {
            title: 'Consejos para un buen resultado',
            content: (
              <p>
                Usa imágenes nítidas, con buena luz y el documento derecho. Elige el idioma correcto: así se reconocen bien las
                tildes y la ñ. La letra manuscrita no se reconoce bien. Revisa siempre el resultado, sobre todo números e importes.
              </p>
            ),
          },
          {
            title: 'Privacidad',
            content: (
              <p>
                El reconocimiento se hace en tu propio navegador: el archivo no se sube a ningún servidor. Solo se descargan, desde
                nuestra web, los datos del idioma, que tu navegador guarda para la próxima vez.
              </p>
            ),
          },
        ]}
      />
    </div>
  )
}
