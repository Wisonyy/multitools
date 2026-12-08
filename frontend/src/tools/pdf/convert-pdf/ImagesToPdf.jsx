import { useState } from 'react'
import { FileOutput } from 'lucide-react'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import FileThumb from '../../../components/files/FileThumb.jsx'
import PreviewDialog from '../../../components/files/PreviewDialog.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import ResultPanel from '../../../components/files/ResultPanel.jsx'
import SortableCard from '../../../components/files/SortableCard.jsx'
import SelectField from '../../../components/ui/SelectField.jsx'
import useDragReorder from '../../../hooks/useDragReorder.js'
import { MB, baseName, formatBytes, moveItem } from '../../../utils/files.js'
import { imagesToPdf } from '../../../services/pdf/pdfOps.js'

const MAX_FILES = 50
const MAX_SIZE = 30 * MB

export default function ImagesToPdf() {
  const [images, setImages] = useState([]) // { id, file, kind, name, size }
  const [options, setOptions] = useState({ pageSize: 'a4', orientation: 'auto', margin: 'small' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null) // { outputs, names }
  const [preview, setPreview] = useState(null)

  const move = (from, to) => setImages((prev) => moveItem(prev, from, to))
  const { itemProps, dragging, over } = useDragReorder(move)

  const add = (accepted) => {
    setResult(null)
    setImages((prev) => [...prev, ...accepted])
  }
  const reset = () => {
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
      setResult({ outputs: [{ name: `${name}.pdf`, data, mime: 'application/pdf' }], names: images.map((i) => i.name) })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (result) {
    return (
      <>
        <ResultPanel
          outputs={result.outputs}
          onReset={reset}
          pageLabel={(_, p) => result.names[p]}
          note={`${result.names.length} ${result.names.length === 1 ? 'imagen' : 'imágenes'} · una por página, en el orden elegido.`}
        />
        <button type="button" onClick={() => setResult(null)} className="mt-3 text-sm font-medium text-brand-700 hover:underline">
          ← Volver a ordenar las imágenes
        </button>
      </>
    )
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
          <p className="mt-5 text-sm text-slate-500">
            Cada imagen será una página. El número indica la página que ocupará: arrastra las tarjetas o usa las flechas para cambiar el orden.
          </p>
          <ol className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
            {images.map((img, i) => (
              <SortableCard
                key={img.id}
                position={i}
                total={images.length}
                name={img.name}
                thumb={<FileThumb source={img.file} kind={img.kind} />}
                onPreview={() => setPreview(img)}
                onMove={(delta) => move(i, i + delta)}
                onRemove={() => setImages((prev) => prev.filter((x) => x.id !== img.id))}
                dragProps={itemProps(i)}
                isDragging={dragging === i}
                isOver={over === i && dragging !== i}
              >
                Página {i + 1} · {formatBytes(img.size)}
              </SortableCard>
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
              Crear PDF con {images.length} {images.length === 1 ? 'imagen' : 'imágenes'}
            </ProcessButton>
          </div>
        </>
      )}

      {preview && <PreviewDialog item={{ name: preview.name, kind: preview.kind, source: preview.file }} onClose={() => setPreview(null)} />}
    </>
  )
}
