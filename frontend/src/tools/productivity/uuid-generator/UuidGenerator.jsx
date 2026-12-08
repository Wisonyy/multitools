import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Download, RefreshCw, XCircle } from 'lucide-react'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import CopyButton from '../../../components/ui/CopyButton.jsx'
import Field from '../../../components/ui/Field.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { downloadTextFile } from '../../../utils/download.js'
import { formatUuid, generateUuids, uuidV7Date, validateUuid } from './uuidUtils.js'

const COUNTS = [1, 5, 10, 25, 50, 100, 500, 1000]
const versions = [
  { id: 4, label: 'Versión 4', hint: 'Aleatorio · el más usado' },
  { id: 7, label: 'Versión 7', hint: 'Ordenable por fecha' },
]
const dateTime = new Intl.DateTimeFormat('es', { dateStyle: 'long', timeStyle: 'medium' })
const segment = (active) =>
  `rounded-xl px-3 py-2.5 text-left transition sm:text-center ${active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`

export default function UuidGenerator() {
  const [version, setVersion] = useState(4)
  const [count, setCount] = useState(1)
  const [format, setFormat] = useState({ uppercase: false, hyphens: true, braces: false })
  const [uuids, setUuids] = useState([])
  const [checkText, setCheckText] = useState('')

  const generate = useCallback(() => setUuids(generateUuids(version, count)), [version, count])
  useEffect(() => {
    generate()
  }, [generate])

  // El formato se aplica al mostrar: cambiarlo no genera UUID nuevos
  const formatted = useMemo(() => uuids.map((u) => formatUuid(u, format)), [uuids, format])
  const allText = formatted.join('\n')
  const check = checkText.trim() ? validateUuid(checkText) : null
  const setFormatKey = (key) => (value) => setFormat((f) => ({ ...f, [key]: value }))

  return (
    <div>
      {/* Versión */}
      <div role="radiogroup" aria-label="Versión de UUID" className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5">
        {versions.map((v) => (
          <button key={v.id} type="button" role="radio" aria-checked={version === v.id} onClick={() => setVersion(v.id)} className={segment(version === v.id)}>
            <span className="block text-sm font-semibold">{v.label}</span>
            <span className="block text-xs text-slate-500">{v.hint}</span>
          </button>
        ))}
      </div>

      {/* Opciones */}
      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <label htmlFor="uuid-count" className="text-sm font-medium text-slate-700">Cantidad</label>
          <select
            id="uuid-count"
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
          >
            {COUNTS.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Checkbox checked={format.uppercase} onChange={setFormatKey('uppercase')}>Mayúsculas</Checkbox>
          <Checkbox checked={format.hyphens} onChange={setFormatKey('hyphens')}>Con guiones</Checkbox>
          <Checkbox checked={format.braces} onChange={setFormatKey('braces')}>Entre llaves {'{ }'}</Checkbox>
        </div>
      </div>

      {/* Resultado */}
      <div className="mt-5" aria-live="polite">
        {formatted.length === 1 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-slate-50 px-4 py-6 ring-1 ring-slate-200 sm:flex-row sm:justify-between">
            <code className="font-mono text-base break-all text-slate-900 sm:text-xl">{formatted[0]}</code>
            <CopyButton text={formatted[0]} />
          </div>
        ) : (
          <textarea
            readOnly
            value={allText}
            rows={Math.min(formatted.length, 10)}
            aria-label={`${formatted.length} UUID generados`}
            className="w-full resize-y rounded-2xl bg-slate-50 px-4 py-3 font-mono text-sm text-slate-900 ring-1 ring-slate-200 outline-none focus:ring-brand-300"
            onFocus={(e) => e.target.select()}
          />
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={generate} className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700">
          <RefreshCw className="h-4 w-4" aria-hidden="true" /> Generar {count > 1 ? 'nuevos' : 'otro'}
        </button>
        {count > 1 && (
          <>
            <CopyButton text={allText} label={`Copiar los ${count}`} className="py-2.5" />
            <button
              type="button"
              onClick={() => downloadTextFile(`uuid-v${version}-${count}.txt`, allText + '\n')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" /> Descargar .txt
            </button>
          </>
        )}
      </div>

      {/* Validador */}
      <section className="mt-10 rounded-2xl p-5 ring-1 ring-slate-200" aria-labelledby="uuid-check-title">
        <h2 id="uuid-check-title" className="text-lg font-semibold text-slate-900">Comprobar un UUID</h2>
        <p className="mt-1 text-sm text-slate-500">Pega un UUID para saber si es válido y qué versión es.</p>
        <Field
          label="UUID a comprobar"
          type="text"
          autoComplete="off"
          spellCheck={false}
          maxLength={60}
          placeholder="Ej. 550e8400-e29b-41d4-a716-446655440000"
          value={checkText}
          onChange={(e) => setCheckText(e.target.value)}
          className="mt-4 [&_input]:font-mono"
        />
        {check && (
          <div
            className={`mt-3 flex items-start gap-2 rounded-xl px-4 py-3 text-sm ring-1 ${
              check.valid ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-rose-200'
            }`}
            role="status"
          >
            {check.valid ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
            <span>
              {check.message}
              {check.valid && check.version === 7 && <> Creado el {dateTime.format(uuidV7Date(check.normalized))}.</>}
            </span>
          </div>
        )}
      </section>

      <ToolInfo
        sections={[
          {
            title: '¿Qué es un UUID?',
            content: (
              <p>
                Un UUID (o GUID en el mundo Microsoft) es un identificador de 128 bits que se escribe como 32 caracteres
                hexadecimales, por ejemplo <code>550e8400-e29b-41d4-a716-446655440000</code>. Se usa para identificar
                registros en bases de datos, archivos, pedidos o dispositivos sin necesidad de un servidor central.
              </p>
            ),
          },
          {
            title: '¿Versión 4 o versión 7?',
            content: (
              <>
                <p><strong>v4</strong> es completamente aleatorio: es el más común y sirve para casi todo.</p>
                <p>
                  <strong>v7</strong> empieza con la fecha y hora de creación, por lo que los UUID se ordenan solos por
                  antigüedad. Es la opción recomendada para claves de bases de datos (estándar RFC 9562).
                </p>
              </>
            ),
          },
          {
            title: '¿Pueden repetirse?',
            content: (
              <p>
                En la práctica, no. Un UUID v4 tiene 122 bits aleatorios: tendrías que generar miles de millones por segundo
                durante décadas para tener una probabilidad apreciable de repetir uno. Los generamos en tu navegador con el
                generador criptográfico del sistema.
              </p>
            ),
          },
        ]}
      />
    </div>
  )
}
