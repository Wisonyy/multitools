import { useMemo, useState } from 'react'
import { ArrowUp, Download, Trash2 } from 'lucide-react'
import CopyButton from '../../../components/ui/CopyButton.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { downloadTextFile } from '../../../utils/download.js'
import { getTransform, transforms } from './transforms.js'

const MAX_LENGTH = 200000
const textareaClass =
  'w-full resize-y rounded-xl border border-slate-200 px-4 py-3 leading-relaxed text-slate-800 shadow-sm outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100'

export default function TextConverter() {
  const [text, setText] = useState('')
  const [transformId, setTransformId] = useState('upper')
  const output = useMemo(() => getTransform(transformId).fn(text), [text, transformId])

  return (
    <div>
      <label htmlFor="tc-input" className="mb-1.5 block text-sm font-medium text-slate-700">Texto original</label>
      <textarea
        id="tc-input"
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, MAX_LENGTH))}
        placeholder="Escribe o pega aquí el texto que quieres convertir…"
        className={`${textareaClass} bg-white`}
      />

      <fieldset className="mt-4">
        <legend className="mb-2 text-sm font-medium text-slate-700">Convertir a</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
          {transforms.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={t.id === transformId}
              onClick={() => setTransformId(t.id)}
              className={`truncate rounded-xl px-3 py-2 text-sm font-medium transition ${
                t.id === transformId ? 'bg-ink text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </fieldset>

      <label htmlFor="tc-output" className="mt-6 mb-1.5 block text-sm font-medium text-slate-700">Resultado</label>
      <textarea
        id="tc-output"
        rows={6}
        readOnly
        value={output}
        placeholder="Aquí aparecerá el texto convertido."
        className={`${textareaClass} bg-slate-50`}
        aria-live="polite"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        <CopyButton text={output} label="Copiar resultado" />
        <button
          type="button"
          onClick={() => setText(output)}
          disabled={!output || output === text}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          title="Para aplicar otra conversión encima de esta"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" /> Usar como texto original
        </button>
        <button
          type="button"
          onClick={() => downloadTextFile('texto-convertido.txt', output)}
          disabled={!output}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <Download className="h-4 w-4" aria-hidden="true" /> Descargar .txt
        </button>
        <button
          type="button"
          onClick={() => setText('')}
          disabled={!text}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" /> Borrar
        </button>
      </div>

      <ToolInfo
        sections={[
          {
            title: '¿Qué conversiones puedo hacer?',
            content: (
              <ul className="list-disc space-y-1 pl-5">
                <li><strong>Mayúsculas / minúsculas / tipo oración / tipo título</strong>: para corregir textos escritos con el bloqueo de mayúsculas o dar formato a títulos.</li>
                <li><strong>Quitar tildes, espacios extra o saltos de línea</strong>: útil al copiar texto de un PDF o de una web.</li>
                <li><strong>slug, camelCase y snake_case</strong>: para crear URLs amigables o nombres de variables en programación.</li>
              </ul>
            ),
          },
          {
            title: 'Consejo',
            content: (
              <p>
                Pulsa «Usar como texto original» para encadenar varias conversiones, por ejemplo quitar saltos de línea y
                después pasar a tipo oración.
              </p>
            ),
          },
          {
            title: 'Privacidad',
            content: <p>Las conversiones se hacen en tu navegador. Tu texto no se envía a ningún servidor.</p>,
          },
        ]}
      />
    </div>
  )
}
