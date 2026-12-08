import { useDeferredValue, useMemo, useState } from 'react'
import { Trash2 } from 'lucide-react'
import CopyButton from '../../../components/ui/CopyButton.jsx'
import StatCard from '../../../components/ui/StatCard.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { formatNumber } from '../../../utils/numbers.js'
import { MAX_LENGTH, analyzeText } from './textStats.js'

const n = (v) => new Intl.NumberFormat('es').format(v)

export default function WordCounter() {
  const [text, setText] = useState('')
  // useDeferredValue: con textos muy largos, escribir sigue siendo fluido
  const deferredText = useDeferredValue(text)
  const stats = useMemo(() => analyzeText(deferredText), [deferredText])

  return (
    <div>
      <label htmlFor="wc-text" className="mb-1.5 block text-sm font-medium text-slate-700">Tu texto</label>
      <textarea
        id="wc-text"
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, MAX_LENGTH))}
        rows={10}
        placeholder="Escribe o pega aquí tu texto…"
        className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 leading-relaxed text-slate-800 shadow-sm outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className={`text-xs ${text.length >= MAX_LENGTH ? 'font-medium text-rose-600' : 'text-slate-400'}`}>
          {text.length >= MAX_LENGTH ? `Has llegado al máximo de ${n(MAX_LENGTH)} caracteres.` : `Máximo ${n(MAX_LENGTH)} caracteres.`}
        </p>
        <div className="flex gap-2">
          <CopyButton text={text} label="Copiar texto" />
          <button
            type="button"
            onClick={() => setText('')}
            disabled={!text}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Borrar
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-live="polite">
        <StatCard value={n(stats.words)} label={stats.words === 1 ? 'palabra' : 'palabras'} highlight />
        <StatCard value={n(stats.characters)} label="caracteres" />
        <StatCard value={n(stats.charactersNoSpaces)} label="sin espacios" />
        <StatCard value={n(stats.sentences)} label={stats.sentences === 1 ? 'frase' : 'frases'} />
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-2.5 rounded-xl bg-slate-50 p-5 text-sm ring-1 ring-slate-200 sm:grid-cols-2">
        {[
          ['Párrafos', n(stats.paragraphs)],
          ['Líneas', n(stats.lines)],
          ['Tiempo de lectura', stats.readingTime],
          ['Tiempo para leerlo en voz alta', stats.speakingTime],
          ['Longitud media de palabra', `${formatNumber(Math.round(stats.averageWordLength * 10) / 10)} letras`],
          ['Palabra más larga', stats.longestWord || '—'],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-slate-500">{label}</dt>
            <dd className="truncate font-semibold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

      {stats.keywords.length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Palabras más repetidas</h2>
          <ul className="mt-3 space-y-2">
            {stats.keywords.map((k) => (
              <li key={k.word} className="flex items-center gap-3 text-sm">
                <span className="w-32 truncate font-medium text-slate-800 sm:w-44">{k.word}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <span className="block h-full rounded-full bg-brand-500" style={{ width: `${(k.count / stats.keywords[0].count) * 100}%` }} />
                </span>
                <span className="w-24 text-right text-slate-500 tabular-nums">{k.count} · {formatNumber(Math.round(k.density * 10) / 10)} %</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ToolInfo
        sections={[
          {
            title: '¿Para qué sirve?',
            content: (
              <p>
                Para comprobar la extensión de redacciones, trabajos académicos, artículos de blog, descripciones de producto
                o publicaciones con límite de caracteres. La lista de palabras más repetidas te ayuda a evitar repeticiones y
                a revisar las palabras clave de un texto para SEO.
              </p>
            ),
          },
          {
            title: '¿Cómo se cuentan las palabras?',
            content: (
              <p>
                Usamos las reglas de separación de texto del propio navegador para el español: los signos de puntuación no
                cuentan como palabras, los números sí, y los emojis cuentan como un solo carácter. El tiempo de lectura se
                calcula a 200 palabras por minuto y el de lectura en voz alta a 130.
              </p>
            ),
          },
          {
            title: 'Privacidad',
            content: <p>Tu texto se analiza en tu navegador. No se envía a ningún servidor ni se guarda.</p>,
          },
        ]}
      />
    </div>
  )
}
