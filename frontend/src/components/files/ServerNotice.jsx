import { ServerCog } from 'lucide-react'

/**
 * Aviso honesto: esta herramienta envía el archivo al servidor (a diferencia de las demás).
 * `document`: true para documentos de Office, que se convierten en una carpeta temporal.
 */
export default function ServerNotice({ document = false }) {
  return (
    <p className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
      <ServerCog className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
      <span>
        {document
          ? 'Para esta herramienta tu documento se envía a nuestro servidor mediante conexión cifrada. Se convierte en una carpeta temporal que se borra al terminar: no se guarda ni se comparte.'
          : 'Para esta herramienta tu PDF se envía a nuestro servidor mediante conexión cifrada. Se procesa en memoria y se descarta al terminar: no se guarda ni se comparte.'}
      </span>
    </p>
  )
}

/** Texto del botón mientras se sube y procesa el archivo. */
export function progressLabel(upload, processingText) {
  if (upload === null) return ''
  return upload < 1 ? `Subiendo… ${Math.round(upload * 100)} %` : processingText
}
