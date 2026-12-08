import { useState } from 'react'
import { FileOutput, FileSpreadsheet, FileText, Presentation, X } from 'lucide-react'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import ResultPanel from '../../../components/files/ResultPanel.jsx'
import ServerNotice, { progressLabel } from '../../../components/files/ServerNotice.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { postFile } from '../../../services/api.js'
import { MB, baseName, formatBytes } from '../../../utils/files.js'

const MAX_SIZE = 50 * MB

/** Textos e iconos de cada tipo de documento. */
const KINDS = {
  word: {
    name: 'Word',
    icon: FileText,
    color: 'text-blue-600 bg-blue-50',
    drop: 'Elige o arrastra tu documento de Word',
    tips: [
      'Se respetan los estilos, tablas, imágenes, encabezados y pies de página.',
      'Si el documento usa una fuente poco común que no tenemos, se sustituye por otra parecida. Para un resultado idéntico, usa fuentes habituales (Arial, Calibri, Times New Roman…).',
    ],
  },
  excel: {
    name: 'Excel',
    icon: FileSpreadsheet,
    color: 'text-emerald-600 bg-emerald-50',
    drop: 'Elige o arrastra tu hoja de cálculo de Excel',
    tips: [
      'Se convierten todas las hojas del libro, cada una en sus propias páginas.',
      'El resultado sigue la configuración de impresión del archivo: si una tabla sale cortada, ajusta en Excel el «Área de impresión» o «Ajustar a una página» y vuelve a convertirla.',
    ],
  },
  powerpoint: {
    name: 'PowerPoint',
    icon: Presentation,
    color: 'text-orange-600 bg-orange-50',
    drop: 'Elige o arrastra tu presentación de PowerPoint',
    tips: [
      'Cada diapositiva se convierte en una página del PDF.',
      'Las animaciones, transiciones, vídeos y sonidos no se pueden pasar a PDF: se guarda el aspecto final de cada diapositiva.',
    ],
  },
}

/**
 * Convierte documentos de Office a PDF usando el backend (LibreOffice).
 * @param {{ kind: 'word'|'excel'|'powerpoint' }} props
 */
export default function OfficeToPdf({ kind }) {
  const config = KINDS[kind]
  const Icon = config.icon
  const [item, setItem] = useState(null)
  const [upload, setUpload] = useState(null)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const reset = () => {
    setItem(null)
    setResult(null)
    setError('')
  }

  const run = async () => {
    setError('')
    setUpload(0)
    try {
      const form = new FormData()
      form.append('file', item.file, item.name)
      form.append('kind', kind)
      const { data } = await postFile('/api/office/to-pdf', form, { onUploadProgress: setUpload })
      setResult(data)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setUpload(null)
    }
  }

  return (
    <div>
      {!item && (
        <FileDropzone
          kinds={[kind]}
          maxSize={MAX_SIZE}
          onFiles={([f]) => {
            setItem(f)
            setError('')
          }}
          title={config.drop}
        />
      )}

      {item && result && (
        <ResultPanel
          outputs={[{ name: `${baseName(item.name)}.pdf`, data: result, mime: 'application/pdf' }]}
          onReset={reset}
          server
          note={`«${item.name}» convertido a PDF. Revisa la vista previa antes de descargarlo.`}
        />
      )}

      {item && !result && (
        <>
          <div className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200">
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg ${config.color}`}>
              <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-slate-800" title={item.name}>{item.name}</p>
              <p className="text-sm text-slate-500">
                {config.name} · {formatBytes(item.size)}
              </p>
            </div>
            <button type="button" onClick={reset} disabled={upload !== null} className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40">
              <X className="h-4 w-4" aria-hidden="true" /> Cambiar archivo
            </button>
          </div>

          <ServerNotice document />
          <ErrorNote className="mt-4">{error}</ErrorNote>
          <div className="mt-5">
            <ProcessButton
              icon={FileOutput}
              busy={upload !== null}
              busyLabel={progressLabel(upload, 'Convirtiendo… puede tardar unos segundos')}
              onClick={run}
            >
              Convertir a PDF
            </ProcessButton>
          </div>
        </>
      )}

      <ToolInfo
        sections={[
          { title: `Cómo pasar ${config.name} a PDF`, content: <ul className="list-disc space-y-1 pl-5">{config.tips.map((t) => <li key={t}>{t}</li>)}</ul> },
          {
            title: 'Formatos admitidos',
            content: (
              <p>
                Archivos de {config.name} de hasta {formatBytes(MAX_SIZE)}. También se aceptan los formatos de versiones antiguas y
                de LibreOffice. Por seguridad, no se admiten archivos con macros ni documentos protegidos con contraseña.
              </p>
            ),
          },
          {
            title: 'Privacidad',
            content: (
              <p>
                La conversión se hace en nuestro servidor con LibreOffice. El documento se envía por conexión cifrada, se
                convierte en una carpeta temporal que se borra al terminar y nunca se guarda ni se comparte.
              </p>
            ),
          },
        ]}
      />
    </div>
  )
}
