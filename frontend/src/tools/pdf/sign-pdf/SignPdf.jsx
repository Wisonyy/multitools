import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Copy, PenLine, Plus, X } from 'lucide-react'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import PdfFileHeader from '../../../components/files/PdfFileHeader.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import ResultPanel from '../../../components/files/ResultPanel.jsx'
import Spinner from '../../../components/Spinner.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import usePdfFile from '../../../hooks/usePdfFile.js'
import { renderPage } from '../../../services/pdf/pdfRender.js'
import { addImages } from '../../../services/pdf/pdfStamp.js'
import { MB, baseName } from '../../../utils/files.js'
import SignatureMaker from './SignatureMaker.jsx'

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
let nextId = 1

/** Página grande sobre la que se colocan las firmas arrastrándolas. */
function PageCanvas({ doc, pageIndex, onAspect, children }) {
  const canvasRef = useRef(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    setReady(false)
    const offscreen = document.createElement('canvas')
    renderPage(doc, pageIndex + 1, { width: 1100, canvas: offscreen })
      .then(() => {
        if (cancelled || !canvasRef.current) return
        const target = canvasRef.current
        target.width = offscreen.width
        target.height = offscreen.height
        target.getContext('2d').drawImage(offscreen, 0, 0)
        onAspect(offscreen.width / offscreen.height)
        setReady(true)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [doc, pageIndex, onAspect])

  return (
    <div className="relative mx-auto w-full max-w-[560px] select-none">
      <canvas ref={canvasRef} role="img" aria-label={`Página ${pageIndex + 1}`} className={`block w-full bg-white shadow ring-1 ring-slate-200 ${ready ? '' : 'invisible'}`} />
      {!ready && <div className="absolute inset-0 animate-pulse rounded bg-slate-200" aria-hidden="true" />}
      {ready && children}
    </div>
  )
}

/** Una firma colocada: se mueve arrastrándola y cambia de tamaño con la esquina. */
function PlacedSignature({ placement, url, onChange, onRemove, pageAspect, signatureAspect }) {
  const start = useRef(null)
  const height = placement.width * signatureAspect * pageAspect

  const begin = (e, kind) => {
    e.preventDefault()
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    const rect = e.currentTarget.closest('[data-page]').getBoundingClientRect()
    start.current = { kind, x: e.clientX, y: e.clientY, rect, from: placement }
  }
  const drag = (e) => {
    const s = start.current
    if (!s) return
    const dx = (e.clientX - s.x) / s.rect.width
    const dy = (e.clientY - s.y) / s.rect.height
    if (s.kind === 'move') {
      onChange({ left: clamp(s.from.left + dx, 0, 1 - s.from.width), top: clamp(s.from.top + dy, 0, 1 - height) })
    } else {
      const maxByHeight = (1 - s.from.top) / (signatureAspect * pageAspect)
      onChange({ width: clamp(s.from.width + dx, 0.05, Math.min(1 - s.from.left, maxByHeight)) })
    }
  }
  const end = () => {
    start.current = null
  }
  // Con el teclado: flechas para mover, Supr para quitar
  const keys = (e) => {
    const step = e.shiftKey ? 0.05 : 0.01
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    if (moves[e.key]) {
      e.preventDefault()
      const [dx, dy] = moves[e.key]
      onChange({ left: clamp(placement.left + dx, 0, 1 - placement.width), top: clamp(placement.top + dy, 0, 1 - height) })
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      onRemove()
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Firma colocada. Arrástrala o usa las flechas para moverla."
      onPointerDown={(e) => begin(e, 'move')}
      onPointerMove={drag}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={keys}
      className="group absolute cursor-move touch-none outline-2 outline-offset-2 outline-brand-500 border-2 border-dashed border-brand-500 focus-visible:outline"
      style={{ left: `${placement.left * 100}%`, top: `${placement.top * 100}%`, width: `${placement.width * 100}%`, height: `${height * 100}%` }}
    >
      <img src={url} alt="" draggable={false} className="pointer-events-none h-full w-full" />
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onRemove}
        aria-label="Quitar esta firma"
        className="absolute -top-3 -right-3 grid h-6 w-6 place-items-center rounded-full bg-rose-600 text-white shadow"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <span
        onPointerDown={(e) => begin(e, 'resize')}
        onPointerMove={drag}
        onPointerUp={end}
        onPointerCancel={end}
        aria-hidden="true"
        className="absolute -right-2 -bottom-2 h-5 w-5 cursor-nwse-resize rounded-full border-2 border-white bg-brand-600 shadow"
      />
    </div>
  )
}

export default function SignPdf() {
  const { item, loading, error: loadError, load, clear } = usePdfFile()
  const [signature, setSignature] = useState(null) // { png, url, aspect }
  const [pageIndex, setPageIndex] = useState(0)
  const [pageAspect, setPageAspect] = useState(0.75) // ancho / alto de la página visible
  const [placements, setPlacements] = useState([]) // { id, page, left, top, width }
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const reset = () => {
    clear()
    setResult(null)
    setError('')
    setPlacements([])
    setPageIndex(0)
  }

  const onPage = placements.filter((p) => p.page === pageIndex)
  const update = (id, patch) => setPlacements((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  const remove = (id) => setPlacements((list) => list.filter((p) => p.id !== id))

  const addHere = () => {
    const width = 0.3
    const height = width * signature.aspect * pageAspect
    setPlacements((list) => [...list, { id: nextId++, page: pageIndex, left: 0.6, top: clamp(0.82 - height, 0, 1 - height), width }])
  }

  // Copia la última firma de esta página en la misma posición de todas las demás páginas
  const copyToAll = () => {
    const model = onPage.at(-1)
    if (!model) return
    setPlacements((list) => [
      ...list,
      ...Array.from({ length: item.pageCount }, (_, page) => page)
        .filter((page) => !list.some((p) => p.page === page))
        .map((page) => ({ ...model, id: nextId++, page })),
    ])
  }

  const run = async () => {
    setBusy(true)
    setError('')
    try {
      // El alto relativo depende de la forma de cada página, que puede ser distinta
      const aspects = new Map()
      for (const page of new Set(placements.map((p) => p.page))) {
        const viewport = (await item.doc.getPage(page + 1)).getViewport({ scale: 1 })
        aspects.set(page, viewport.width / viewport.height)
      }
      const boxes = placements.map(({ page, left, top, width }) => {
        const height = width * signature.aspect * aspects.get(page)
        return { page, left, top: Math.min(top, 1 - height), width, height }
      })
      setResult(await addImages(item.bytes, signature.png, boxes))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const signedPages = new Set(placements.map((p) => p.page)).size

  return (
    <div>
      {!item && !loading && <FileDropzone kinds={['pdf']} maxSize={100 * MB} onFiles={([f]) => load(f)} title="Elige o arrastra el PDF que quieres firmar" />}
      {loading && <Spinner label="Abriendo el PDF…" />}
      <ErrorNote className="mt-3">{loadError}</ErrorNote>

      {item && result && (
        <ResultPanel outputs={[{ name: `${baseName(item.name)}-firmado.pdf`, data: result, mime: 'application/pdf' }]} onReset={reset} />
      )}

      {item && !result && (
        <>
          <PdfFileHeader item={item} onClear={reset} />

          <h2 className="mt-6 mb-3 font-semibold text-slate-900">1. Crea tu firma</h2>
          <SignatureMaker onChange={setSignature} />
          {signature && (
            <div className="mt-3 flex items-center gap-3 text-sm text-slate-600">
              Así se verá:
              <img src={signature.url} alt="Tu firma" className="h-12 max-w-[200px] rounded bg-white object-contain p-1 ring-1 ring-slate-200" />
            </div>
          )}

          <h2 className="mt-8 mb-3 font-semibold text-slate-900">2. Colócala en el documento</h2>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setPageIndex((i) => i - 1)} disabled={pageIndex === 0} aria-label="Página anterior" className="rounded-lg p-2 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40">
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-28 text-center text-sm text-slate-700" aria-live="polite">
                Página {pageIndex + 1} de {item.pageCount}
              </span>
              <button type="button" onClick={() => setPageIndex((i) => i + 1)} disabled={pageIndex >= item.pageCount - 1} aria-label="Página siguiente" className="rounded-lg p-2 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40">
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={addHere} disabled={!signature} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-2 text-sm font-medium text-brand-800 ring-1 ring-brand-200 hover:bg-brand-100 disabled:opacity-40">
                <Plus className="h-4 w-4" aria-hidden="true" /> Poner firma en esta página
              </button>
              {item.pageCount > 1 && (
                <button type="button" onClick={copyToAll} disabled={!signature || onPage.length === 0} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40">
                  <Copy className="h-4 w-4" aria-hidden="true" /> Repetir en todas las páginas
                </button>
              )}
            </div>
          </div>
          {!signature && <p className="mt-2 text-sm text-slate-500">Primero crea tu firma en el paso 1.</p>}

          <div className="mt-4 rounded-2xl bg-slate-100 p-4">
            <PageCanvas doc={item.doc} pageIndex={pageIndex} onAspect={setPageAspect}>
              <div data-page className="absolute inset-0">
                {signature &&
                  onPage.map((p) => (
                    <PlacedSignature key={p.id} placement={p} url={signature.url} signatureAspect={signature.aspect} pageAspect={pageAspect} onChange={(patch) => update(p.id, patch)} onRemove={() => remove(p.id)} />
                  ))}
              </div>
            </PageCanvas>
          </div>
          <p className="mt-2 text-center text-xs text-slate-500">
            Arrastra la firma para moverla y usa el punto azul de la esquina para cambiar su tamaño.
            {placements.length > 0 && ` Firmas colocadas: ${placements.length} (en ${signedPages} página${signedPages === 1 ? '' : 's'}).`}
          </p>

          <ErrorNote className="mt-4">{error}</ErrorNote>
          <div className="mt-5">
            <ProcessButton icon={PenLine} busy={busy} busyLabel="Firmando…" onClick={run} disabled={!signature || placements.length === 0}>
              Firmar PDF
            </ProcessButton>
          </div>
        </>
      )}

      <ToolInfo
        sections={[
          {
            title: '¿Qué tipo de firma es?',
            content: (
              <p>
                Es una firma visual: tu firma se añade como imagen en el documento, igual que si lo firmaras a mano y lo
                escanearas. Sirve para muchos trámites cotidianos, pero no es una firma electrónica cualificada ni usa un
                certificado digital. Si un organismo te pide firma con certificado, necesitarás su herramienta oficial.
              </p>
            ),
          },
          {
            title: '¿Puedo usar una foto de mi firma?',
            content: (
              <p>
                Sí. Firma en un papel blanco, hazle una foto con buena luz y súbela en «Subir imagen». Quitamos el fondo blanco
                para que la firma se vea limpia sobre el documento.
              </p>
            ),
          },
          {
            title: 'Privacidad',
            content: <p>Todo se hace en tu navegador: ni el PDF ni tu firma se suben a ningún servidor ni se guardan.</p>,
          },
        ]}
      />
    </div>
  )
}
