import { useEffect, useState } from 'react'
import { Check, ClipboardCopy, FileText, Plus, Trash2, UserPlus, X } from 'lucide-react'
import { DOCX_MIME } from '../../../components/files/DocumentResult.jsx'
import Field from '../../../components/ui/Field.jsx'
import SelectField from '../../../components/ui/SelectField.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { downloadBlob } from '../../../utils/download.js'
import { SOURCE_TYPES, buildInTextCitation, buildReference, missingFields, referenceHtml, referenceText, sortReferences } from './apa.js'
import { referencesToDocx } from './exportDocx.js'
import SaveToAccount from '../../../components/account/SaveToAccount.jsx'

const STORAGE_KEY = 'mto-apa-referencias'
const MONTH_OPTIONS = [{ value: '', label: '—' }, ...['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'].map((m, i) => ({ value: String(i + 1), label: m }))]
const emptyPerson = () => ({ type: 'person', last: '', first: '' })
const emptySource = (type = 'book') => ({ type, authors: [emptyPerson()], editors: [emptyPerson()], year: '', month: '', day: '', title: '', chapterTitle: '', bookTitle: '', edition: '', publisher: '', journal: '', volume: '', issue: '', pages: '', site: '', url: '', doi: '' })

function loadList() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(data) ? data.filter((i) => Array.isArray(i?.parts)) : []
  } catch {
    return []
  }
}

/** Copia con formato (cursivas) cuando el navegador lo permite; si no, como texto plano. */
async function copyRich(html, plain) {
  try {
    if (window.ClipboardItem && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([plain], { type: 'text/plain' }) })])
    } else {
      await navigator.clipboard.writeText(plain)
    }
    return true
  } catch {
    return false
  }
}

function CopyRich({ html, plain, label = 'Copiar', disabled }) {
  const [state, setState] = useState('idle')
  useEffect(() => {
    if (state === 'idle') return undefined
    const timer = setTimeout(() => setState('idle'), 2000)
    return () => clearTimeout(timer)
  }, [state])
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={async () => setState((await copyRich(html, plain)) ? 'ok' : 'error')}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
    >
      {state === 'ok' ? <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" /> : <ClipboardCopy className="h-4 w-4" aria-hidden="true" />}
      {state === 'ok' ? '¡Copiado!' : state === 'error' ? 'No se pudo copiar' : label}
    </button>
  )
}

const Rendered = ({ parts }) => parts.map((p, i) => (p.italic ? <i key={i}>{p.text}</i> : <span key={i}>{p.text}</span>))

/** Editor de una lista de personas u organizaciones (autores o editores). onChange recibe una función (lista → lista). */
function PeopleEditor({ label, people, onChange, allowEmpty }) {
  const update = (index, patch) => onChange((list) => list.map((p, i) => (i === index ? { ...p, ...patch } : p)))
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-slate-700">{label}</legend>
      <div className="space-y-2">
        {people.map((p, i) => (
          <div key={i} className="flex items-start gap-2">
            <select
              aria-label={`Tipo de ${label.toLowerCase()} ${i + 1}`}
              value={p.type}
              onChange={(e) => update(i, e.target.value === 'group' ? { type: 'group', name: '' } : emptyPerson())}
              className="w-32 shrink-0 rounded-xl border border-slate-200 bg-white px-2 py-3 text-sm text-slate-700"
            >
              <option value="person">Persona</option>
              <option value="group">Organización</option>
            </select>
            <div className="grid flex-1 gap-2 sm:grid-cols-2">
              {p.type === 'group' ? (
                <input aria-label="Nombre de la organización" placeholder="Ej. Organización Mundial de la Salud" value={p.name} onChange={(e) => update(i, { name: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-3 text-sm sm:col-span-2" />
              ) : (
                <>
                  <input aria-label="Apellidos" placeholder="Apellidos (ej. García Márquez)" value={p.last} onChange={(e) => update(i, { last: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-3 text-sm" />
                  <input aria-label="Nombre" placeholder="Nombre (ej. Gabriel)" value={p.first} onChange={(e) => update(i, { first: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-3 text-sm" />
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => onChange((list) => list.filter((_, j) => j !== i))}
              disabled={!allowEmpty && people.length === 1}
              aria-label="Quitar"
              className="rounded-lg p-3 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => onChange((list) => [...list, emptyPerson()])} className="mt-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50">
        <UserPlus className="h-4 w-4" aria-hidden="true" /> Añadir otro
      </button>
      {allowEmpty && people.length === 0 && <p className="mt-1 text-xs text-slate-500">Sin autor: el título ocupará su lugar en la referencia.</p>}
    </fieldset>
  )
}

export default function ApaCitation() {
  const [lang, setLang] = useState('es')
  const [source, setSource] = useState(() => emptySource())
  const [list, setList] = useState(loadList)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
    } catch {
      // almacenamiento lleno o bloqueado: la lista sigue funcionando en esta visita
    }
  }, [list])

  const set = (patch) => setSource((s) => ({ ...s, ...patch }))
  const field = (key, label, props = {}) => <Field label={label} value={source[key]} onChange={(e) => set({ [key]: e.target.value })} autoComplete="off" {...props} />

  const parts = buildReference(source, lang)
  const citation = buildInTextCitation(source, lang)
  const warnings = missingFields(source)
  const ready = warnings.length === 0
  const sorted = sortReferences(list)

  const add = () => {
    setList((l) => [...l, { id: crypto.randomUUID(), lang, parts }])
    setSource(emptySource(source.type))
    setAdded(true)
    setTimeout(() => setAdded(false), 2500)
  }

  const allHtml = sorted.map((i) => `<p style="margin-left:0.5in;text-indent:-0.5in">${referenceHtml(i.parts)}</p>`).join('')
  const allText = sorted.map((i) => referenceText(i.parts)).join('\n\n')

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div role="tablist" aria-label="Tipo de fuente" className="flex flex-wrap gap-2">
          {SOURCE_TYPES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={source.type === s.id}
              onClick={() => set({ type: s.id })}
              className={`rounded-xl px-3 py-2 text-sm font-medium transition ${source.type === s.id ? 'bg-ink text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <SelectField
          className="w-44"
          label="Idioma del trabajo"
          value={lang}
          onChange={(e) => setLang(e.target.value)}
          options={[{ value: 'es', label: 'Español' }, { value: 'en', label: 'Inglés' }]}
        />
      </div>

      <form className="mt-6 space-y-5" onSubmit={(e) => e.preventDefault()} noValidate>
        <PeopleEditor label="Autores" people={source.authors} onChange={(fn) => setSource((s) => ({ ...s, authors: fn(s.authors) }))} allowEmpty />

        {source.type === 'chapter' && field('chapterTitle', 'Título del capítulo')}
        {source.type !== 'chapter' && field('title', source.type === 'article' ? 'Título del artículo' : source.type === 'web' ? 'Título de la página' : 'Título del libro', { hint: 'En APA solo va en mayúscula la primera palabra y los nombres propios.' })}

        <div className="grid gap-4 sm:grid-cols-3">
          {field('year', 'Año', { inputMode: 'numeric', maxLength: 5, placeholder: 'Ej. 2024', hint: 'Déjalo vacío si no tiene fecha.' })}
          {source.type === 'web' && (
            <>
              <SelectField label="Mes (opcional)" options={MONTH_OPTIONS} value={source.month} onChange={(e) => set({ month: e.target.value })} />
              {field('day', 'Día (opcional)', { inputMode: 'numeric', maxLength: 2 })}
            </>
          )}
          {(source.type === 'book' || source.type === 'chapter') && field('edition', 'Edición (si no es la 1.ª)', { inputMode: 'numeric', maxLength: 3, placeholder: 'Ej. 2' })}
        </div>

        {source.type === 'chapter' && (
          <>
            <PeopleEditor label="Editores del libro" people={source.editors} onChange={(fn) => setSource((s) => ({ ...s, editors: fn(s.editors) }))} allowEmpty />
            <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
              {field('bookTitle', 'Título del libro')}
              {field('pages', 'Páginas', { placeholder: 'Ej. 45-67' })}
            </div>
          </>
        )}

        {source.type === 'article' && (
          <div className="grid gap-4 sm:grid-cols-[1fr_100px_100px_130px]">
            {field('journal', 'Revista')}
            {field('volume', 'Volumen')}
            {field('issue', 'Número')}
            {field('pages', 'Páginas', { placeholder: 'Ej. 112-130' })}
          </div>
        )}

        {(source.type === 'book' || source.type === 'chapter') && field('publisher', 'Editorial')}
        {source.type === 'web' && field('site', 'Nombre del sitio web', { placeholder: 'Ej. BBC News Mundo' })}

        <div className="grid gap-4 sm:grid-cols-2">
          {source.type !== 'web' && field('doi', 'DOI (si tiene)', { placeholder: 'Ej. 10.1037/0000165-000' })}
          {field('url', source.type === 'web' ? 'URL' : 'URL (si no tiene DOI)', { type: 'url', placeholder: 'https://…' })}
        </div>
      </form>

      <section className="mt-8 rounded-2xl bg-violet-50 p-5 ring-1 ring-violet-200" aria-live="polite">
        <h2 className="text-sm font-semibold text-violet-900">Referencia</h2>
        <p className="mt-2 pl-8 -indent-8 font-serif text-lg leading-relaxed text-slate-900">
          <Rendered parts={parts} />
        </p>
        <h2 className="mt-4 text-sm font-semibold text-violet-900">Cita en el texto</h2>
        <p className="mt-1 text-slate-800">
          Entre paréntesis: <span className="font-serif"><Rendered parts={citation.parenthetical} /></span> · Narrativa: <span className="font-serif"><Rendered parts={citation.narrative} /></span>
        </p>
        {!ready && <p className="mt-3 text-sm text-amber-800">Falta {warnings.join(', ')}.</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <CopyRich html={referenceHtml(parts)} plain={referenceText(parts)} label="Copiar referencia" disabled={!ready} />
          <CopyRich html={referenceHtml(citation.parenthetical)} plain={referenceText(citation.parenthetical)} label="Copiar cita" disabled={!ready} />
          <button type="button" onClick={add} disabled={!ready} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
            {added ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
            {added ? 'Añadida a tu lista' : 'Añadir a mi lista'}
          </button>
        </div>
      </section>

      {list.length > 0 && (
        <section className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Mi lista de referencias ({list.length})</h2>
            <div className="flex flex-wrap gap-2">
              <CopyRich html={allHtml} plain={allText} label="Copiar todas" />
              <button
                type="button"
                onClick={async () => downloadBlob('referencias-apa.docx', await referencesToDocx(sorted, { lang: sorted[0]?.lang }), DOCX_MIME)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <FileText className="h-4 w-4" aria-hidden="true" /> Descargar Word
              </button>
              <SaveToAccount compact name="referencias-apa.docx" getFile={async () => ({ data: await referencesToDocx(sorted, { lang: sorted[0]?.lang }), mime: DOCX_MIME })} />
              <button type="button" onClick={() => window.confirm('¿Borrar todas las referencias de la lista?') && setList([])} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-50">
                <Trash2 className="h-4 w-4" aria-hidden="true" /> Vaciar
              </button>
            </div>
          </div>
          <p className="mt-1 text-xs text-slate-500">Ordenada alfabéticamente, como pide APA. Se guarda solo en este navegador.</p>
          <ol className="mt-4 space-y-3">
            {sorted.map((item) => (
              <li key={item.id} className="flex items-start gap-3 rounded-xl bg-white p-4 ring-1 ring-slate-200">
                <p className="flex-1 pl-8 -indent-8 font-serif leading-relaxed text-slate-900">
                  <Rendered parts={item.parts} />
                </p>
                <button type="button" onClick={() => setList((l) => l.filter((i) => i.id !== item.id))} aria-label="Quitar de la lista" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      <ToolInfo
        sections={[
          {
            title: '¿Qué es el formato APA?',
            content: (
              <p>
                Es el estilo de citas de la American Psychological Association, el más usado en trabajos universitarios. Aquí
                se sigue la 7.ª edición: en el texto citas al autor y el año, y al final incluyes la lista de referencias
                completa, ordenada alfabéticamente y con sangría francesa.
              </p>
            ),
          },
          {
            title: 'Consejos',
            content: (
              <ul className="list-disc space-y-1 pl-5">
                <li>Con tres o más autores, en el texto se escribe solo el primero seguido de «et al.».</li>
                <li>Si la fuente tiene DOI, úsalo en lugar de la URL.</li>
                <li>Al pegar en Word o Google Docs se conservan las cursivas.</li>
                <li>Revisa siempre las mayúsculas de los títulos y las indicaciones de tu profesor o universidad.</li>
              </ul>
            ),
          },
          {
            title: 'Privacidad',
            content: <p>Todo funciona en tu navegador. Tu lista de referencias se guarda solo en este dispositivo y puedes vaciarla cuando quieras.</p>,
          },
        ]}
      />
    </div>
  )
}
