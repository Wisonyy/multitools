import { useState } from 'react'
import { Download, FileText, RotateCcw } from 'lucide-react'
import Checkbox from '../ui/Checkbox.jsx'
import CopyButton from '../ui/CopyButton.jsx'
import { downloadBlob, downloadTextFile } from '../../utils/download.js'
import { buildDocx } from '../../services/document/buildDocx.js'
import { modelToText } from '../../services/document/layout.js'
import ErrorNote from './ErrorNote.jsx'
import SaveToAccount from '../account/SaveToAccount.jsx'

export const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

/** Muestra el texto obtenido de un documento y permite copiarlo o descargarlo como .txt o Word. */
export default function DocumentResult({ model, fileBase, onReset, note, language }) {
  const [pageMarks, setPageMarks] = useState(false)
  const [error, setError] = useState('')
  const text = modelToText(model, { pageMarks })
  const pageCount = model.pages.length

  const downloadWord = async () => {
    setError('')
    try {
      downloadBlob(`${fileBase}.docx`, await buildDocx(model, { language }), DOCX_MIME)
    } catch {
      setError('No se pudo crear el archivo de Word.')
    }
  }

  return (
    <div className="mt-5">
      {note && <p className="mb-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">{note}</p>}
      {pageCount > 1 && (
        <Checkbox checked={pageMarks} onChange={setPageMarks} className="mb-2">Marcar dónde empieza cada página</Checkbox>
      )}
      <textarea
        readOnly
        value={text}
        aria-label="Texto obtenido"
        className="h-96 w-full resize-y rounded-xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-800 shadow-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={downloadWord} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 font-semibold text-white shadow-sm hover:bg-brand-700">
          <FileText className="h-4 w-4" aria-hidden="true" /> Descargar Word
        </button>
        <button type="button" onClick={() => downloadTextFile(`${fileBase}.txt`, text)} className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
          <Download className="h-4 w-4" aria-hidden="true" /> Descargar .txt
        </button>
        <CopyButton text={text} label="Copiar todo" />
        <SaveToAccount name={`${fileBase}.docx`} getFile={async () => ({ data: await buildDocx(model, { language }), mime: DOCX_MIME })} />
      </div>
      <ErrorNote className="mt-3">{error}</ErrorNote>
      <button type="button" onClick={onReset} className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <RotateCcw className="h-4 w-4" aria-hidden="true" /> Empezar de nuevo
      </button>
    </div>
  )
}
