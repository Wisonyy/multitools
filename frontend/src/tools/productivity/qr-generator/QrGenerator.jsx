import { useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { Download, Info, QrCode as QrIcon, TriangleAlert } from 'lucide-react'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import Field from '../../../components/ui/Field.jsx'
import SelectField from '../../../components/ui/SelectField.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { downloadTextFile, downloadUrl } from '../../../utils/download.js'
import { MAX_TEXT, buildPayload, colorWarning, qrTypes } from './qrPayload.js'

const SIZES = [256, 512, 1024, 2048]
const LEVELS = [
  { value: 'L', label: 'Baja (7 %) · QR más simple' },
  { value: 'M', label: 'Media (15 %) · recomendada' },
  { value: 'Q', label: 'Alta (25 %)' },
  { value: 'H', label: 'Máxima (30 %) · para imprimir' },
]

/** Pequeño campo de color con su etiqueta. */
function ColorInput({ label, value, onChange }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-200">
      {label}
      <span className="flex items-center gap-2">
        <span className="font-mono text-xs text-slate-500 uppercase">{value}</span>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent" />
      </span>
    </label>
  )
}

export default function QrGenerator() {
  const [type, setType] = useState('text')
  const [data, setData] = useState({ text: '', ssid: '', password: '', security: 'WPA', hidden: false, to: '', subject: '', body: '', phone: '' })
  const [style, setStyle] = useState({ dark: '#14161a', light: '#ffffff', level: 'M', size: 1024, margin: true })
  const [svg, setSvg] = useState('')
  const [renderError, setRenderError] = useState('')

  const set = (key) => (e) => setData((d) => ({ ...d, [key]: e?.target ? e.target.value : e }))
  const setStyleKey = (key) => (value) => setStyle((s) => ({ ...s, [key]: value }))

  const { payload, error, note } = useMemo(() => buildPayload(type, data), [type, data])
  const warning = colorWarning(style.dark, style.light)
  const qrOptions = useMemo(
    () => ({ errorCorrectionLevel: style.level, margin: style.margin ? 4 : 1, color: { dark: style.dark, light: style.light } }),
    [style.level, style.margin, style.dark, style.light],
  )

  // Generamos la vista previa (SVG) con una pequeña espera para no recalcular en cada tecla
  useEffect(() => {
    if (!payload) {
      setSvg('')
      setRenderError('')
      return
    }
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const result = await QRCode.toString(payload, { ...qrOptions, type: 'svg' })
        if (!cancelled) {
          setSvg(result)
          setRenderError('')
        }
      } catch {
        if (!cancelled) {
          setSvg('')
          setRenderError('El contenido es demasiado largo para este nivel de corrección. Acórtalo o baja el nivel de corrección.')
        }
      }
    }, 150)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [payload, qrOptions])

  // La vista previa se muestra como imagen (más seguro que insertar HTML)
  const previewSrc = svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : ''

  const downloadPng = async () => {
    const url = await QRCode.toDataURL(payload, { ...qrOptions, width: style.size })
    downloadUrl(`codigo-qr-${style.size}px.png`, url)
  }
  const downloadSvg = () => downloadTextFile('codigo-qr.svg', svg, 'image/svg+xml')

  const shownError = error || renderError

  return (
    <div>
      {/* Tipo de contenido */}
      <div role="tablist" aria-label="Tipo de código QR" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {qrTypes.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={type === t.id}
            onClick={() => setType(t.id)}
            className={`rounded-xl px-3 py-2.5 text-sm font-medium transition ${type === t.id ? 'bg-ink text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-8 md:grid-cols-[1fr_280px]">
        {/* Datos y estilo */}
        <div className="space-y-4">
          {type === 'text' && (
            <div>
              <label htmlFor="qr-text" className="mb-1.5 block text-sm font-medium text-slate-700">Enlace o texto</label>
              <textarea
                id="qr-text"
                rows={4}
                maxLength={MAX_TEXT + 100}
                value={data.text}
                onChange={set('text')}
                placeholder="Ej. https://www.tuweb.com"
                className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-800 shadow-sm outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
              />
            </div>
          )}

          {type === 'wifi' && (
            <>
              <Field label="Nombre de la red (SSID)" value={data.ssid} onChange={set('ssid')} autoComplete="off" maxLength={64} placeholder="Ej. MiCasa_WiFi" />
              <SelectField
                label="Seguridad"
                value={data.security}
                onChange={set('security')}
                options={[
                  { value: 'WPA', label: 'WPA / WPA2 / WPA3 (la más común)' },
                  { value: 'WEP', label: 'WEP (antigua)' },
                  { value: 'nopass', label: 'Sin contraseña' },
                ]}
              />
              {data.security !== 'nopass' && (
                <Field label="Contraseña de la red" value={data.password} onChange={set('password')} autoComplete="off" spellCheck={false} maxLength={63} />
              )}
              <Checkbox checked={data.hidden} onChange={set('hidden')}>Es una red oculta</Checkbox>
            </>
          )}

          {type === 'email' && (
            <>
              <Field label="Correo de destino" type="email" value={data.to} onChange={set('to')} autoComplete="off" maxLength={254} placeholder="nombre@ejemplo.com" />
              <Field label="Asunto (opcional)" value={data.subject} onChange={set('subject')} maxLength={200} />
              <Field label="Mensaje (opcional)" value={data.body} onChange={set('body')} maxLength={800} />
            </>
          )}

          {type === 'phone' && (
            <Field label="Número de teléfono" type="tel" value={data.phone} onChange={set('phone')} autoComplete="off" maxLength={24} placeholder="Ej. +52 55 1234 5678" hint="Incluye el prefijo internacional si se va a escanear desde otros países." />
          )}

          {shownError && (
            <p className="flex items-start gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200" role="alert">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {shownError}
            </p>
          )}
          {note && (
            <p className="flex items-start gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800 ring-1 ring-brand-100" role="status">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {note}
            </p>
          )}

          <fieldset className="rounded-2xl p-4 ring-1 ring-slate-200">
            <legend className="px-1 text-sm font-semibold text-slate-900">Diseño</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <ColorInput label="Color del código" value={style.dark} onChange={setStyleKey('dark')} />
              <ColorInput label="Color de fondo" value={style.light} onChange={setStyleKey('light')} />
            </div>
            <SelectField
              label="Corrección de errores"
              className="mt-3"
              value={style.level}
              onChange={(e) => setStyleKey('level')(e.target.value)}
              options={LEVELS}
            />
            <Checkbox checked={style.margin} onChange={setStyleKey('margin')} className="mt-3">Margen blanco alrededor (recomendado)</Checkbox>
            {warning && (
              <p className="mt-3 flex items-start gap-2 text-sm text-amber-700" role="status">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {warning}
              </p>
            )}
          </fieldset>
        </div>

        {/* Vista previa y descarga */}
        <div className="md:sticky md:top-24 md:self-start">
          <div className="grid aspect-square place-items-center overflow-hidden rounded-2xl bg-slate-50 ring-1 ring-slate-200">
            {previewSrc ? (
              <img src={previewSrc} alt="Vista previa del código QR" className="h-full w-full" />
            ) : (
              <div className="p-6 text-center text-sm text-slate-400">
                <QrIcon className="mx-auto mb-2 h-12 w-12 text-slate-300" aria-hidden="true" />
                Tu código QR aparecerá aquí
              </div>
            )}
          </div>

          <SelectField
            label="Tamaño del PNG"
            className="mt-4"
            value={style.size}
            onChange={(e) => setStyleKey('size')(Number(e.target.value))}
            options={SIZES.map((s) => ({ value: s, label: `${s} × ${s} px` }))}
          />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={downloadPng}
              disabled={!svg}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-3 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-40"
            >
              <Download className="h-4 w-4" aria-hidden="true" /> PNG
            </button>
            <button
              type="button"
              onClick={downloadSvg}
              disabled={!svg}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="h-4 w-4" aria-hidden="true" /> SVG
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500">PNG para web y redes; SVG para imprimir a cualquier tamaño sin perder calidad.</p>
        </div>
      </div>

      <ToolInfo
        sections={[
          {
            title: '¿Caducan los códigos QR?',
            content: (
              <p>
                No. Los códigos que generas aquí son <strong>estáticos</strong>: la información va dentro del propio código, así
                que funcionan para siempre y no dependen de nuestra web. Eso sí, si el enlace al que apuntan deja de existir, el
                QR llevará a una página rota.
              </p>
            ),
          },
          {
            title: 'QR de Wi-Fi',
            content: (
              <p>
                Al escanearlo con la cámara del móvil (Android o iPhone), el teléfono se conecta a la red sin escribir la
                contraseña. Ideal para casas, oficinas, bares o alojamientos.
              </p>
            ),
          },
          {
            title: 'Consejos para que se lea bien',
            content: (
              <ul className="list-disc space-y-1 pl-5">
                <li>Usa un color oscuro sobre fondo claro y deja el margen blanco.</li>
                <li>Para imprimir, elige corrección «Máxima» y descarga en SVG; no lo imprimas a menos de 2 × 2 cm.</li>
                <li>Pruébalo siempre con tu móvil antes de imprimirlo.</li>
              </ul>
            ),
          },
          {
            title: 'Privacidad',
            content: <p>El código se genera en tu navegador. Ni el contenido ni las contraseñas de Wi-Fi se envían a ningún servidor.</p>,
          },
        ]}
      />
    </div>
  )
}
