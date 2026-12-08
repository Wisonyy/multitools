import { useState } from 'react'
import { FileArchive } from 'lucide-react'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import FileThumb from '../../../components/files/FileThumb.jsx'
import PdfFileHeader from '../../../components/files/PdfFileHeader.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import ResultPanel from '../../../components/files/ResultPanel.jsx'
import ServerNotice, { progressLabel } from '../../../components/files/ServerNotice.jsx'
import Spinner from '../../../components/Spinner.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import usePdfFile from '../../../hooks/usePdfFile.js'
import { postFile } from '../../../services/api.js'
import { MB, baseName, formatBytes } from '../../../utils/files.js'

const LEVELS = [
  { id: 'baja', title: 'Ligera', text: 'Sin pérdida de calidad. Reduce poco, sobre todo en PDF de texto.' },
  { id: 'recomendada', title: 'Recomendada', text: 'Buena calidad y bastante menos peso. Ideal para enviar por correo.' },
  { id: 'maxima', title: 'Máxima', text: 'El menor tamaño posible. Las fotos pierden algo de nitidez.' },
]

export default function CompressPdf() {
  const { item, loading, error: loadError, load, clear } = usePdfFile()
  const [level, setLevel] = useState('recomendada')
  const [upload, setUpload] = useState(null) // progreso de subida (0–1) o null si no está trabajando
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const reset = () => {
    clear()
    setResult(null)
    setError('')
  }

  const run = async () => {
    setError('')
    setUpload(0)
    try {
      const form = new FormData()
      form.append('file', new Blob([item.bytes], { type: 'application/pdf' }), 'documento.pdf')
      form.append('level', level)
      const { data } = await postFile('/api/pdf/compress', form, { onUploadProgress: setUpload })
      setResult({ data, before: item.size })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setUpload(null)
    }
  }

  const saved = result ? 1 - result.data.length / result.before : 0
  const note = result
    ? saved > 0.01
      ? `Antes ${formatBytes(result.before)} → ahora ${formatBytes(result.data.length)} (${Math.round(saved * 100)} % menos).`
      : 'Este PDF ya estaba muy optimizado y no se pudo reducir más. Puedes probar con el nivel «Máxima».'
    : ''

  return (
    <div>
      {!item && !loading && <FileDropzone kinds={['pdf']} maxSize={100 * MB} onFiles={([f]) => load(f)} title="Elige o arrastra el PDF que quieres comprimir" />}
      {loading && <Spinner label="Abriendo el PDF…" />}
      <ErrorNote className="mt-3">{loadError}</ErrorNote>

      {item && result && (
        <ResultPanel outputs={[{ name: `${baseName(item.name)}-comprimido.pdf`, data: result.data, mime: 'application/pdf' }]} onReset={reset} note={note} server />
      )}

      {item && !result && (
        <>
          <PdfFileHeader item={item} onClear={reset} />
          <div className="mt-5 grid gap-5 sm:grid-cols-[140px_1fr]">
            <FileThumb source={item.bytes} kind="pdf" className="hidden sm:grid" />
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-slate-700">Nivel de compresión</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {LEVELS.map((l) => (
                  <label
                    key={l.id}
                    className={`cursor-pointer rounded-xl p-3 ring-1 transition ${level === l.id ? 'bg-brand-50 ring-2 ring-brand-500' : 'bg-white ring-slate-200 hover:ring-brand-300'}`}
                  >
                    <input type="radio" name="level" value={l.id} checked={level === l.id} onChange={() => setLevel(l.id)} className="sr-only" />
                    <span className="block font-semibold text-slate-900">{l.title}</span>
                    <span className="mt-1 block text-xs text-slate-600">{l.text}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <ServerNotice />
          <ErrorNote className="mt-4">{error}</ErrorNote>
          <div className="mt-5">
            <ProcessButton icon={FileArchive} busy={upload !== null} busyLabel={progressLabel(upload, 'Comprimiendo…')} onClick={run}>
              Comprimir PDF
            </ProcessButton>
          </div>
        </>
      )}

      <ToolInfo
        sections={[
          {
            title: '¿Cuánto se reduce?',
            content: (
              <p>
                Depende del contenido. Los PDF con fotos o escaneados suelen reducirse mucho (a veces más de un 70 %). Los PDF
                que solo tienen texto ya ocupan poco y apenas cambian. Si no se consigue reducir, te devolvemos el archivo tal
                cual.
              </p>
            ),
          },
          {
            title: '¿Se pierde calidad?',
            content: (
              <p>
                El texto y los gráficos vectoriales no se tocan, así que siguen nítidos. En los niveles «Recomendada» y
                «Máxima» se reduce la resolución y la calidad de las fotos grandes.
              </p>
            ),
          },
          {
            title: 'Privacidad',
            content: (
              <p>
                A diferencia de otras herramientas, comprimir requiere procesar el PDF en nuestro servidor. Se envía por
                conexión cifrada, se procesa en memoria y se descarta al responder: no lo guardamos ni lo compartimos. Los PDF
                protegidos con contraseña no se pueden comprimir.
              </p>
            ),
          },
        ]}
      />
    </div>
  )
}
