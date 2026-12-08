import { useEffect, useRef, useState } from 'react'
import { FileText } from 'lucide-react'
import useInView from '../../hooks/useInView.js'
import { renderThumbnail } from '../../services/pdf/pdfRender.js'

/**
 * Miniatura de un archivo: la primera página si es PDF o la propia imagen si es JPG/PNG.
 * @param {{ source: File|Blob|Uint8Array, kind: 'pdf'|'jpeg'|'png' }} props
 */
export default function FileThumb({ source, kind, className = '', width = 200 }) {
  const ref = useRef(null)
  const visible = useInView(ref)
  const [url, setUrl] = useState('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!visible || !source) return
    let cancelled = false
    let objectUrl = ''
    if (kind === 'pdf') {
      ;(async () => {
        try {
          const bytes = source instanceof Uint8Array ? source : new Uint8Array(await source.arrayBuffer())
          const dataUrl = await renderThumbnail(bytes, { width })
          if (!cancelled) setUrl(dataUrl)
        } catch {
          if (!cancelled) setFailed(true)
        }
      })()
    } else {
      const blob = source instanceof Blob ? source : new Blob([source], { type: kind === 'png' ? 'image/png' : 'image/jpeg' })
      objectUrl = URL.createObjectURL(blob)
      setUrl(objectUrl)
    }
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [visible, source, kind, width])

  return (
    <div ref={ref} className={`grid aspect-[3/4] place-items-center overflow-hidden rounded-lg bg-slate-50 ${className}`}>
      {url ? (
        <img
          src={url}
          alt=""
          className={`max-h-full max-w-full object-contain ${kind === 'pdf' ? 'bg-white shadow-sm ring-1 ring-slate-200' : ''}`}
          style={{ imageOrientation: 'from-image' }}
        />
      ) : failed ? (
        <FileText className="h-8 w-8 text-slate-300" aria-hidden="true" />
      ) : (
        <div className="h-3/4 w-3/5 animate-pulse rounded bg-slate-200" aria-hidden="true" />
      )}
    </div>
  )
}
