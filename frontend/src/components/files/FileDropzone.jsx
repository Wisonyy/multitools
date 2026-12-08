import { useEffect, useId, useRef, useState } from 'react'
import { TriangleAlert, Upload } from 'lucide-react'
import { FILE_KINDS, formatBytes, validateFiles } from '../../utils/files.js'

/**
 * Zona para arrastrar o elegir archivos. Valida tipo real, tamaño y cantidad
 * y solo entrega a `onFiles` los archivos correctos.
 */
export default function FileDropzone({
  kinds = ['pdf'],
  multiple = false,
  maxSize,
  maxFiles = 1,
  current = 0,
  onFiles,
  title,
  compact = false,
}) {
  const id = useId()
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [errors, setErrors] = useState([])
  const [busy, setBusy] = useState(false)

  // Si el usuario suelta un archivo fuera de la zona, el navegador lo abriría y se perdería el trabajo
  useEffect(() => {
    const guard = (e) => {
      if (e.dataTransfer?.types?.includes('Files')) e.preventDefault()
    }
    window.addEventListener('dragover', guard)
    window.addEventListener('drop', guard)
    return () => {
      window.removeEventListener('dragover', guard)
      window.removeEventListener('drop', guard)
    }
  }, [])

  const accept = kinds.flatMap((k) => [FILE_KINDS[k].mime, ...FILE_KINDS[k].ext.split(',')]).filter(Boolean).join(',')
  const labels = kinds.map((k) => FILE_KINDS[k].label).join(', ')
  const full = current >= maxFiles

  const handle = async (fileList) => {
    const files = Array.from(fileList || [])
    if (!files.length) return
    setBusy(true)
    const result = await validateFiles(multiple ? files : files.slice(0, 1), { kinds, maxSize, maxFiles, current })
    if (!multiple && files.length > 1) result.errors.push('Solo se puede usar un archivo; se tomó el primero.')
    setErrors(result.errors)
    setBusy(false)
    if (result.accepted.length) onFiles(result.accepted)
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    if (!full) handle(e.dataTransfer.files)
  }

  return (
    <div>
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault()
          if (!full) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition ${
          compact ? 'px-4 py-5' : 'px-6 py-12'
        } ${
          full
            ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-60'
            : dragging
              ? 'border-brand-500 bg-brand-50'
              : 'border-slate-300 bg-white hover:border-brand-400 hover:bg-brand-50/40'
        }`}
      >
        <span className={`grid place-items-center rounded-full bg-brand-600 text-white shadow-sm ${compact ? 'h-9 w-9' : 'h-14 w-14'}`}>
          <Upload className={compact ? 'h-4 w-4' : 'h-6 w-6'} aria-hidden="true" />
        </span>
        <span className={`mt-3 font-semibold text-slate-900 ${compact ? 'text-sm' : 'text-lg'}`}>
          {busy ? 'Comprobando archivos…' : title ?? (multiple ? 'Elige o arrastra tus archivos' : 'Elige o arrastra tu archivo')}
        </span>
        <span className="mt-1 text-sm text-slate-500">
          {labels} · hasta {formatBytes(maxSize)}
          {multiple ? ` cada uno · máximo ${maxFiles}` : ''}
        </span>
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={full || busy}
          className="sr-only"
          onChange={(e) => {
            handle(e.target.files)
            e.target.value = '' // permite volver a elegir el mismo archivo
          }}
        />
      </label>

      {errors.length > 0 && (
        <ul className="mt-3 space-y-1 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200" role="alert">
          {errors.map((err) => (
            <li key={err} className="flex items-start gap-2">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {err}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
