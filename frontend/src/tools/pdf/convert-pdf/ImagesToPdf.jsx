import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, FileOutput, Trash2 } from 'lucide-react'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import ResultPanel from '../../../components/files/ResultPanel.jsx'
import SelectField from '../../../components/ui/SelectField.jsx'
import { MB, baseName, formatBytes, moveItem } from '../../../utils/files.js'
import { imagesToPdf } from '../../../services/pdf/pdfOps.js'

const MAX_FILES = 50
const MAX_SIZE = 30 * MB

export default function ImagesToPdf() {
  const [images, setImages] = useState([]) // { id, file, kind, name, size, url }
  const [options, setOptions] = useState({ pageSize: 'a4', orientation: 'auto', margin: 'small' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  // Las miniaturas usan URLs temporales que hay que liberar al terminar
  const urls = useRef(new Set())
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), [])

  const add = (accepted) => {
    setResult(null)
    const withUrls = accepted.map((a) => {
      const url = URL.createObjectURL(a.file)
      urls.current.add(url)
      return { ...a, url }
    })
    setImages((prev) => [...prev, ...withUrls])
  }
  const remove = (img) => {
    URL.revokeObjectURL(img.url)
    urls.current.delete(img.url)
    setImages((prev) => prev.filter((i) => i.id !== img.id))
  }
  const reset = () => {
    images.forEach((i) => URL.revokeObjectURL(i.url))
    urls.current.clear()
    setImages([])
    setResult(null)
    setError('')
  }
  const set = (key) => (e) => setOptions((o) => ({ ...o, [key]: e.target.value }))

  const run = async () => {
    setBusy(true)
    setError('')
    try {
      const sources = []
      for (const img of images) sources.push({ bytes: new Uint8Array(await img.file.arrayBuffer()), kind: img.kind, name: img.name })
      const data = await imagesToPdf(sources, options)
      const name = images.length === 1 ? baseName(images[0].name) : 'imagenes'
      setResult([{ name: `${name}.pdf`, data, mime: 'application/pdf' }])
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (result) {
    return <ResultPanel outputs={result} onReset={reset} note={`${images.length} imagen${images.length === 1 ? '' : 'es'} · una por página.`} />
  }

  return (
    <>
      <FileDropzone
        kinds={['jpeg', 'png']}
        multiple
        maxSize={MAX_SIZE}
        maxFiles={MAX_FILES}
        current={images.length}
        onFiles={add}
        compact={images.length > 0}
        title={images.length ? 'Añadir más imágenes' : 'Elige o arrastra tus fotos o imágenes'}
      />

      {images.length > 0 && (
        <>
          <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
            {images.map((img, i) => (
              <li key={img.id} className="rounded-xl bg-white p-2 ring-1 ring-slate-200">
                <div className="grid aspect-[3/4] place-items-center overflow-hidden rounded-lg bg-slate-50">
                  {/* image-orientation: from-image respeta el giro EXIF igual que el PDF */}
                  <img src={img.url} alt="" className="max-h-full max-w-full object-contain" style={{ imageOrientation: 'from-image' }} />
                </div>
                <p className="mt-1 truncate text-xs text-slate-600" title={img.name}>
                  {i + 1}. {img.name}
                </p>
                <p className="text-xs text-slate-400">{formatBytes(img.size)}</p>
                <div className="mt-1 flex justify-center">
                  <button type="button" onClick={() => setImages((p) => moveItem(p, i, i - 1))} disabled={i === 0} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label={`Mover ${img.name} antes`}>
                    <ArrowUp className="h-4 w-4 -rotate-90 sm:rotate-0" />
                  </button>
                  <button type="button" onClick={() => setImages((p) => moveItem(p, i, i + 1))} disabled={i === images.length - 1} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label={`Mover ${img.name} después`}>
                    <ArrowDown className="h-4 w-4 -rotate-90 sm:rotate-0" />
                  </button>
                  <button type="button" onClick={() => remove(img)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600" aria-label={`Quitar ${img.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <SelectField
              label="Tamaño de página"
              value={options.pageSize}
              onChange={set('pageSize')}
              options={[
                { value: 'a4', label: 'A4' },
                { value: 'fit', label: 'Igual que la imagen' },
              ]}
            />
            <SelectField
              label="Orientación"
              value={options.orientation}
              onChange={set('orientation')}
              disabled={options.pageSize === 'fit'}
              options={[
                { value: 'auto', label: 'Automática' },
                { value: 'portrait', label: 'Vertical' },
                { value: 'landscape', label: 'Horizontal' },
              ]}
            />
            <SelectField
              label="Margen"
              value={options.margin}
              onChange={set('margin')}
              options={[
                { value: 'none', label: 'Sin margen' },
                { value: 'small', label: 'Pequeño' },
                { value: 'large', label: 'Grande' },
              ]}
            />
          </div>

          <ErrorNote className="mt-4">{error}</ErrorNote>
          <div className="mt-5">
            <ProcessButton icon={FileOutput} busy={busy} busyLabel="Creando PDF…" onClick={run}>
              Crear PDF con {images.length} imagen{images.length === 1 ? '' : 'es'}
            </ProcessButton>
          </div>
        </>
      )}
    </>
  )
}
