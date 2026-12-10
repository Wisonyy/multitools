import { useState } from 'react'
import { Eye, EyeOff, FileLock2, LockOpen, X } from 'lucide-react'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import ResultPanel from '../../../components/files/ResultPanel.jsx'
import ServerNotice, { progressLabel } from '../../../components/files/ServerNotice.jsx'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import Field from '../../../components/ui/Field.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { postFile } from '../../../services/api.js'
import { MB, baseName, formatBytes } from '../../../utils/files.js'

export default function UnlockPdf() {
  // Un PDF protegido no se puede abrir aquí para contar páginas: solo comprobamos que sea un PDF (lo hace FileDropzone)
  const [item, setItem] = useState(null) // { name, size, bytes }
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [rights, setRights] = useState(false)
  const [upload, setUpload] = useState(null)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const load = async ({ file, name, size }) => {
    setItem({ name, size, bytes: new Uint8Array(await file.arrayBuffer()) })
    setError('')
  }

  const reset = () => {
    setItem(null)
    setResult(null)
    setError('')
    setPassword('')
    setRights(false)
  }

  const run = async () => {
    setError('')
    setUpload(0)
    try {
      const form = new FormData()
      form.append('file', new Blob([item.bytes], { type: 'application/pdf' }), 'documento.pdf')
      form.append('password', password)
      const { data } = await postFile('/api/pdf/unlock', form, { onUploadProgress: setUpload })
      setResult(data)
      setPassword('')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setUpload(null)
    }
  }

  return (
    <div>
      {!item && <FileDropzone kinds={['pdf']} maxSize={100 * MB} onFiles={([f]) => load(f)} title="Elige o arrastra el PDF protegido" />}

      {item && result && (
        <ResultPanel
          outputs={[{ name: `${baseName(item.name)}-desbloqueado.pdf`, data: result, mime: 'application/pdf' }]}
          onReset={reset}
          server
          note="Listo: el PDF ya no pide contraseña y no tiene restricciones para imprimir, copiar o editar."
        />
      )}

      {item && !result && (
        <>
          <div className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200">
            <FileLock2 className="h-6 w-6 shrink-0 text-rose-500" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-slate-800" title={item.name}>{item.name}</p>
              <p className="text-sm text-slate-500">{formatBytes(item.size)}</p>
            </div>
            <button type="button" onClick={reset} className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100">
              <X className="h-4 w-4" aria-hidden="true" /> Cambiar archivo
            </button>
          </div>

          <div className="mt-5 max-w-md space-y-4">
            <Field
              label="Contraseña del PDF"
              type={visible ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              maxLength={128}
              hint="Déjala vacía si el PDF se abre sin contraseña pero no te deja imprimir o copiar."
              suffix={
                <button
                  type="button"
                  onClick={() => setVisible((v) => !v)}
                  className="pointer-events-auto rounded-md p-1 text-slate-500 hover:text-slate-800"
                  aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />
            <Checkbox checked={rights} onChange={setRights}>
              El documento es mío o tengo permiso para quitarle la protección.
            </Checkbox>
          </div>

          <ServerNotice />
          <ErrorNote className="mt-4">{error}</ErrorNote>
          <div className="mt-5">
            <ProcessButton icon={LockOpen} busy={upload !== null} busyLabel={progressLabel(upload, 'Desbloqueando…')} onClick={run} disabled={!rights}>
              Desbloquear PDF
            </ProcessButton>
          </div>
        </>
      )}

      <ToolInfo
        sections={[
          {
            title: '¿Necesito saber la contraseña?',
            content: (
              <p>
                Sí, si el PDF la pide para abrirse. Esta herramienta no adivina ni rompe contraseñas: sirve para quitar una
                contraseña que ya conoces y no tener que escribirla cada vez. Si el PDF se abre sin contraseña pero tiene
                restricciones (no deja imprimir o copiar), puedes quitarlas dejando el campo vacío.
              </p>
            ),
          },
          {
            title: 'Úsala con responsabilidad',
            content: <p>Quita la protección solo de documentos tuyos o cuando tengas permiso de su autor.</p>,
          },
          {
            title: 'Privacidad',
            content: (
              <p>
                Para quitar el cifrado, el PDF y la contraseña se envían a nuestro servidor por conexión cifrada. Se procesan en
                memoria y se descartan al responder: no guardamos ni el archivo ni la contraseña.
              </p>
            ),
          },
        ]}
      />
    </div>
  )
}
