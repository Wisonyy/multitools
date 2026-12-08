import { useState } from 'react'
import { Eye, EyeOff, FileLock2, TriangleAlert } from 'lucide-react'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import FileThumb from '../../../components/files/FileThumb.jsx'
import PdfFileHeader from '../../../components/files/PdfFileHeader.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import ResultPanel from '../../../components/files/ResultPanel.jsx'
import ServerNotice, { progressLabel } from '../../../components/files/ServerNotice.jsx'
import Spinner from '../../../components/Spinner.jsx'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import Field from '../../../components/ui/Field.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import usePdfFile from '../../../hooks/usePdfFile.js'
import { postFile } from '../../../services/api.js'
import { MB, baseName } from '../../../utils/files.js'

const MIN_LENGTH = 4
const RECOMMENDED_LENGTH = 8

export default function ProtectPdf() {
  const { item, loading, error: loadError, load, clear } = usePdfFile()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [visible, setVisible] = useState(false)
  const [allowPrint, setAllowPrint] = useState(true)
  const [allowCopy, setAllowCopy] = useState(false)
  const [touched, setTouched] = useState(false)
  const [upload, setUpload] = useState(null)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const passwordError =
    password.length === 0 ? 'Escribe una contraseña.' : password.length < MIN_LENGTH ? `Usa al menos ${MIN_LENGTH} caracteres.` : password.length > 128 ? 'Máximo 128 caracteres.' : ''
  const confirmError = confirm && confirm !== password ? 'Las contraseñas no coinciden.' : ''
  const ready = !passwordError && confirm === password

  const reset = () => {
    clear()
    setResult(null)
    setError('')
    setPassword('')
    setConfirm('')
    setTouched(false)
    setVisible(false)
  }

  const run = async () => {
    setTouched(true)
    if (!ready) return
    setError('')
    setUpload(0)
    try {
      const form = new FormData()
      form.append('file', new Blob([item.bytes], { type: 'application/pdf' }), 'documento.pdf')
      form.append('password', password)
      form.append('allow_print', String(allowPrint))
      form.append('allow_copy', String(allowCopy))
      const { data } = await postFile('/api/pdf/protect', form, { onUploadProgress: setUpload })
      setResult(data)
      // No conservamos la contraseña en la página más tiempo del necesario
      setPassword('')
      setConfirm('')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setUpload(null)
    }
  }

  const toggle = (
    <button
      type="button"
      onClick={() => setVisible((v) => !v)}
      className="pointer-events-auto rounded-md p-1 text-slate-500 hover:text-slate-800"
      aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
    >
      {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  )

  return (
    <div>
      {!item && !loading && <FileDropzone kinds={['pdf']} maxSize={100 * MB} onFiles={([f]) => load(f)} title="Elige o arrastra el PDF que quieres proteger" />}
      {loading && <Spinner label="Abriendo el PDF…" />}
      <ErrorNote className="mt-3">{loadError}</ErrorNote>

      {item && result && (
        <ResultPanel
          outputs={[{ name: `${baseName(item.name)}-protegido.pdf`, data: result, mime: 'application/pdf' }]}
          onReset={reset}
          server
          note="El PDF está cifrado con AES de 256 bits. Al abrirlo te pedirá la contraseña (por eso aquí no se ve la vista previa)."
        />
      )}

      {item && !result && (
        <>
          <PdfFileHeader item={item} onClear={reset} />
          <div className="mt-5 grid gap-5 sm:grid-cols-[140px_1fr]">
            <FileThumb source={item.bytes} kind="pdf" className="hidden sm:grid" />
            <div className="space-y-4">
              <Field
                label="Contraseña para abrir el PDF"
                type={visible ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                spellCheck={false}
                maxLength={128}
                suffix={toggle}
                error={touched ? passwordError : ''}
                hint={password && password.length < RECOMMENDED_LENGTH ? `Recomendado: ${RECOMMENDED_LENGTH} caracteres o más, mezclando letras y números.` : undefined}
              />
              <Field
                label="Repite la contraseña"
                type={visible ? 'text' : 'password'}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                spellCheck={false}
                maxLength={128}
                error={confirmError || (touched && !confirm ? 'Repite la contraseña para confirmarla.' : '')}
              />
              <fieldset className="space-y-2">
                <legend className="mb-1 text-sm font-medium text-slate-700">Permisos para quien lo abra</legend>
                <Checkbox checked={allowPrint} onChange={setAllowPrint}>Permitir imprimir</Checkbox>
                <Checkbox checked={allowCopy} onChange={setAllowCopy}>Permitir copiar el texto</Checkbox>
              </fieldset>
              <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                Guarda la contraseña en un lugar seguro: si la olvidas, no hay forma de recuperar el PDF. Conserva también una copia sin proteger.
              </p>
            </div>
          </div>

          <ServerNotice />
          <ErrorNote className="mt-4">{error}</ErrorNote>
          <div className="mt-5">
            <ProcessButton icon={FileLock2} busy={upload !== null} busyLabel={progressLabel(upload, 'Protegiendo…')} onClick={run}>
              Proteger PDF
            </ProcessButton>
          </div>
        </>
      )}

      <ToolInfo
        sections={[
          {
            title: '¿Qué tan segura es la protección?',
            content: (
              <p>
                Usamos cifrado <strong>AES de 256 bits</strong>, el más fuerte del estándar PDF. Sin la contraseña no se puede
                abrir el documento. La seguridad real depende de la contraseña: cuanto más larga y variada, mejor.
              </p>
            ),
          },
          {
            title: 'Sobre los permisos',
            content: (
              <p>
                Los permisos (imprimir, copiar texto) los respetan los lectores de PDF habituales, pero algunos programas pueden
                ignorarlos. La contraseña de apertura, en cambio, sí es obligatoria siempre.
              </p>
            ),
          },
          {
            title: 'Privacidad',
            content: (
              <p>
                Para cifrar, el PDF y la contraseña se envían a nuestro servidor por conexión cifrada. Se procesan en memoria y
                se descartan al terminar: no guardamos ni el archivo ni la contraseña.
              </p>
            ),
          },
        ]}
      />
    </div>
  )
}
