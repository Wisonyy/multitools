import { useEffect, useRef, useState } from 'react'
import { Eraser } from 'lucide-react'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import Field from '../../../components/ui/Field.jsx'
import { MB } from '../../../utils/files.js'
import { canvasToSignature, imageToCanvas, textToCanvas } from './signatureImage.js'

const MODES = [
  { id: 'draw', label: 'Dibujar' },
  { id: 'type', label: 'Escribir' },
  { id: 'image', label: 'Subir imagen' },
]
const INKS = [
  { value: '#111827', label: 'Negro' },
  { value: '#1e3a8a', label: 'Azul' },
]
// Fuentes del propio sistema; si no existe una, el navegador usa otra parecida
const FONTS = [
  { value: '"Segoe Script", "Brush Script MT", "Snell Roundhand", cursive', label: 'Manuscrita' },
  { value: 'italic "Palatino Linotype", Georgia, serif', label: 'Elegante' },
  { value: '"Segoe Print", "Comic Sans MS", "Chalkboard", cursive', label: 'Informal' },
]

function DrawPad({ ink, onChange }) {
  const canvasRef = useRef(null)
  const drawing = useRef(false)
  const [empty, setEmpty] = useState(true)

  const point = (e) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    return [((e.clientX - rect.left) * canvas.width) / rect.width, ((e.clientY - rect.top) * canvas.height) / rect.height]
  }

  const down = (e) => {
    e.preventDefault()
    canvasRef.current.setPointerCapture(e.pointerId)
    drawing.current = true
    const ctx = canvasRef.current.getContext('2d')
    ctx.strokeStyle = ink
    ctx.fillStyle = ink
    ctx.lineWidth = 5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const [x, y] = point(e)
    ctx.beginPath()
    ctx.arc(x, y, 2.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(x, y)
  }
  const move = (e) => {
    if (!drawing.current) return
    const ctx = canvasRef.current.getContext('2d')
    const [x, y] = point(e)
    ctx.lineTo(x, y)
    ctx.stroke()
  }
  const up = async () => {
    if (!drawing.current) return
    drawing.current = false
    setEmpty(false)
    onChange(await canvasToSignature(canvasRef.current))
  }
  const erase = () => {
    const canvas = canvasRef.current
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height)
    setEmpty(true)
    onChange(null)
  }

  return (
    <div>
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={900}
          height={300}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          aria-label="Zona para dibujar la firma con el ratón o el dedo"
          className="block aspect-[3/1] w-full cursor-crosshair touch-none rounded-xl bg-white ring-1 ring-slate-300"
        />
        {empty && <span className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-slate-400">Firma aquí con el ratón o el dedo</span>}
        <span className="pointer-events-none absolute right-6 bottom-[22%] left-6 border-b border-dashed border-slate-300" aria-hidden="true" />
      </div>
      <button type="button" onClick={erase} disabled={empty} className="mt-2 inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40">
        <Eraser className="h-4 w-4" aria-hidden="true" /> Borrar
      </button>
    </div>
  )
}

function Pills({ name, options, value, onChange, legend }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-slate-700">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm ring-1 transition ${value === o.value ? 'bg-brand-50 font-medium text-brand-800 ring-2 ring-brand-500' : 'bg-white text-slate-600 ring-slate-200 hover:ring-brand-300'}`}>
            <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Crea la imagen de la firma: dibujada, escrita o subida. Llama a onChange({ png, url, aspect }) o null. */
export default function SignatureMaker({ onChange }) {
  const [mode, setMode] = useState('draw')
  const [ink, setInk] = useState(INKS[0].value)
  const [name, setName] = useState('')
  const [font, setFont] = useState(FONTS[0].value)
  const [imageFile, setImageFile] = useState(null)
  const [removeWhite, setRemoveWhite] = useState(true)
  const [imageError, setImageError] = useState('')

  const changeMode = (next) => {
    setMode(next)
    onChange(null)
  }

  // Firma escrita: se vuelve a generar al cambiar texto, fuente o color
  useEffect(() => {
    if (mode !== 'type') return undefined
    let cancelled = false
    const text = name.trim()
    if (!text) {
      onChange(null)
      return undefined
    }
    document.fonts.ready.then(async () => {
      const signature = await canvasToSignature(textToCanvas(text, font, ink))
      if (!cancelled) onChange(signature)
    })
    return () => {
      cancelled = true
    }
  }, [mode, name, font, ink, onChange])

  // Firma subida como imagen
  useEffect(() => {
    if (mode !== 'image' || !imageFile) return undefined
    let cancelled = false
    setImageError('')
    imageToCanvas(imageFile, { removeWhite })
      .then(canvasToSignature)
      .then((signature) => {
        if (cancelled) return
        if (!signature) setImageError('La imagen está vacía o es completamente blanca.')
        onChange(signature)
      })
      .catch(() => !cancelled && setImageError('No se pudo leer la imagen.'))
    return () => {
      cancelled = true
    }
  }, [mode, imageFile, removeWhite, onChange])

  return (
    <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
      <div role="tablist" aria-label="Cómo crear la firma" className="grid grid-cols-3 gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => changeMode(m.id)}
            className={`rounded-xl px-3 py-2 text-sm font-medium transition ${mode === m.id ? 'bg-ink text-white shadow-sm' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'}`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-4">
        {mode !== 'image' && <Pills name="ink" legend="Color de la tinta" options={INKS} value={ink} onChange={setInk} />}
        {mode === 'draw' && <DrawPad ink={ink} onChange={onChange} />}
        {mode === 'type' && (
          <>
            <Field label="Tu nombre" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" placeholder="Ej. Ana García" />
            <Pills name="font" legend="Estilo" options={FONTS} value={font} onChange={setFont} />
          </>
        )}
        {mode === 'image' && (
          <>
            <FileDropzone kinds={['png', 'jpeg']} maxSize={10 * MB} onFiles={([f]) => setImageFile(f.file)} compact title={imageFile ? 'Cambiar imagen de la firma' : 'Elige una foto o imagen de tu firma'} />
            <Checkbox checked={removeWhite} onChange={setRemoveWhite}>Quitar el fondo blanco del papel</Checkbox>
            {imageError && <p className="text-sm text-rose-600" role="alert">{imageError}</p>}
          </>
        )}
      </div>
    </div>
  )
}
