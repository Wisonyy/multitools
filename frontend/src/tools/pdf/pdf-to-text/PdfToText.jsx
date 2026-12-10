import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, FileType, RotateCcw } from 'lucide-react'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import PdfFileHeader from '../../../components/files/PdfFileHeader.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import Spinner from '../../../components/Spinner.jsx'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import CopyButton from '../../../components/ui/CopyButton.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import usePdfFile from '../../../hooks/usePdfFile.js'
import { extractText } from '../../../services/pdf/pdfText.js'
import { downloadTextFile } from '../../../utils/download.js'
import { MB, baseName } from '../../../utils/files.js'

export default function PdfToText() {
  const { item, loading, error: loadError, load, clear } = usePdfFile()
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [pageMarks, setPageMarks] = useState(true)

  const reset = () => {
    clear()
    setResult(null)
    setError('')
  }

  const run = async () => {
    setError('')
    setProgress(0)
    try {
      setResult(await extractText(item.doc, { onProgress: setProgress }))
    } catch (err) {
      setError(errorMessage(err, 'No se pudo leer el texto de este PDF.'))
    } finally {
      setProgress(null)
    }
  }

  const text = result ? (pageMarks ? result.text : result.pages.join('\n\n')) : ''
  const empty = result && result.chars === 0
  const emptyPages = result ? result.pages.filter((p) => !p.trim()).length : 0

  return (
    <div>
      {!item && !loading && <FileDropzone kinds={['pdf']} maxSize={100 * MB} onFiles={([f]) => load(f)} title="Elige o arrastra el PDF del que quieres sacar el texto" />}
      {loading && <Spinner label="Abriendo el PDF…" />}
      <ErrorNote className="mt-3">{loadError}</ErrorNote>

      {item && (
        <>
          <PdfFileHeader item={item} onClear={reset} />

          {!result && (
            <div className="mt-5">
              <ErrorNote className="mb-4">{error}</ErrorNote>
              <ProcessButton icon={FileType} busy={progress !== null} busyLabel={`Leyendo… ${Math.round((progress ?? 0) * 100)} %`} onClick={run}>
                Extraer texto
              </ProcessButton>
            </div>
          )}

          {empty && (
            <ErrorNote className="mt-5">
              Este PDF no tiene texto que se pueda extraer: seguramente es un documento escaneado o una imagen. Usa la
              herramienta{' '}
              <Link to="/ocr-pdf" className="font-semibold underline">OCR: reconocer texto</Link> para leerlo.
            </ErrorNote>
          )}

          {result && !empty && (
            <div className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-600">
                  {result.chars.toLocaleString('es')} caracteres en {result.pages.length} página{result.pages.length === 1 ? '' : 's'}.
                  {emptyPages > 0 && ` ${emptyPages} página${emptyPages === 1 ? '' : 's'} sin texto (quizá imágenes o escaneos).`}
                </p>
                {result.pages.length > 1 && (
                  <Checkbox checked={pageMarks} onChange={setPageMarks}>Marcar dónde empieza cada página</Checkbox>
                )}
              </div>
              <textarea
                readOnly
                value={text}
                aria-label="Texto extraído del PDF"
                className="mt-3 h-96 w-full resize-y rounded-xl border border-slate-200 bg-white p-4 font-mono text-sm leading-relaxed text-slate-800 shadow-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => downloadTextFile(`${baseName(item.name)}.txt`, text)}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 font-semibold text-white shadow-sm hover:bg-brand-700"
                >
                  <Download className="h-4 w-4" aria-hidden="true" /> Descargar .txt
                </button>
                <CopyButton text={text} label="Copiar todo" />
              </div>
            </div>
          )}

          {result && (
            <button type="button" onClick={reset} className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Usar otro PDF
            </button>
          )}
        </>
      )}

      <ToolInfo
        sections={[
          {
            title: '¿Qué PDF funcionan?',
            content: (
              <p>
                Los que tienen texto real: los creados desde Word, desde un programa o al «imprimir como PDF». Si puedes
                seleccionar el texto con el ratón en tu visor de PDF, aquí se podrá extraer. Los documentos escaneados o hechos
                con fotos no tienen texto, solo imágenes.
              </p>
            ),
          },
          {
            title: '¿Se mantiene el formato?',
            content: (
              <p>
                No: se obtiene texto plano, sin negritas, colores ni imágenes. Las tablas y los textos en varias columnas pueden
                salir en un orden distinto al visual. Es ideal para copiar el contenido o buscar en él.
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
