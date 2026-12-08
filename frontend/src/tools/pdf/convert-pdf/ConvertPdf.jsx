import { useState } from 'react'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import ImagesToPdf from './ImagesToPdf.jsx'
import PdfToImages from './PdfToImages.jsx'

const MODES = [
  { id: 'to-image', label: 'PDF a JPG / PNG' },
  { id: 'to-pdf', label: 'Imágenes a PDF' },
]

export default function ConvertPdf() {
  const [mode, setMode] = useState('to-image')

  return (
    <div>
      <div role="tablist" aria-label="Tipo de conversión" className="mb-6 grid grid-cols-2 gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => setMode(m.id)}
            className={`rounded-xl px-3 py-2.5 text-sm font-medium transition ${mode === m.id ? 'bg-ink text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === 'to-image' ? <PdfToImages /> : <ImagesToPdf />}

      <ToolInfo
        sections={[
          {
            title: 'PDF a imagen',
            content: (
              <p>
                Cada página del PDF se convierte en una imagen. Usa <strong>JPG</strong> para documentos con fotos (pesa menos) y{' '}
                <strong>PNG</strong> para texto o gráficos con bordes nítidos. Si hay varias páginas, puedes bajarlas todas en un ZIP.
              </p>
            ),
          },
          {
            title: 'Imágenes a PDF',
            content: (
              <p>
                Junta fotos JPG o PNG en un único PDF, una por página, en el orden que elijas. Las fotos del móvil se colocan
                con su orientación correcta y nunca se amplían por encima de su tamaño real.
              </p>
            ),
          },
          {
            title: 'Privacidad',
            content: <p>La conversión se realiza en tu navegador: ni tus PDF ni tus fotos se suben a ningún servidor.</p>,
          },
        ]}
      />
    </div>
  )
}
