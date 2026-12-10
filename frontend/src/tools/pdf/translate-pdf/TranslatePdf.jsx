import { useEffect, useState } from 'react'
import { ArrowRight, Languages, ServerCog } from 'lucide-react'
import DocumentResult from '../../../components/files/DocumentResult.jsx'
import ErrorNote, { errorMessage } from '../../../components/files/ErrorNote.jsx'
import FileDropzone from '../../../components/files/FileDropzone.jsx'
import FileThumb from '../../../components/files/FileThumb.jsx'
import PdfFileHeader from '../../../components/files/PdfFileHeader.jsx'
import ProcessButton from '../../../components/files/ProcessButton.jsx'
import Spinner from '../../../components/Spinner.jsx'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import SelectField from '../../../components/ui/SelectField.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import useDocumentExtraction, { extractionLabel } from '../../../hooks/useDocumentExtraction.js'
import usePdfFile from '../../../hooks/usePdfFile.js'
import { requestJson } from '../../../services/api.js'
import { countChars } from '../../../services/document/layout.js'
import { translateDocument } from '../../../services/document/translateDocument.js'
import { MB, baseName } from '../../../utils/files.js'

// Idiomas de OCR disponibles (Tesseract) según el idioma del documento
const OCR_FOR = { es: 'spa', en: 'eng' }
const LOCALE = { es: 'es-ES', en: 'en-US', fr: 'fr-FR', pt: 'pt-PT', de: 'de-DE', it: 'it-IT' }

export default function TranslatePdf() {
  const { item, loading, error: loadError, load, clear } = usePdfFile()
  const [languages, setLanguages] = useState(null) // null = cargando, [] = no disponible
  const [source, setSource] = useState('en')
  const [target, setTarget] = useState('es')
  const [ocr, setOcr] = useState(true)
  const [translating, setTranslating] = useState(null) // progreso 0–1 o null
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const extraction = useDocumentExtraction()

  useEffect(() => {
    const controller = new AbortController()
    requestJson('/api/translate/languages', { signal: controller.signal })
      .then(({ languages: list }) => setLanguages(list))
      .catch((err) => err?.name !== 'AbortError' && setLanguages([]))
    return () => controller.abort()
  }, [])

  const sourceInfo = languages?.find((l) => l.code === source)
  const targets = (sourceInfo?.targets ?? []).map((code) => ({ value: code, label: languages.find((l) => l.code === code)?.name ?? code }))
  // Si el destino elegido no es posible desde el nuevo origen, elegimos el primero válido
  useEffect(() => {
    if (targets.length && !targets.some((t) => t.value === target)) setTarget(targets[0].value)
  }, [source, languages]) // eslint-disable-line react-hooks/exhaustive-deps

  const reset = () => {
    extraction.cancel()
    clear()
    setResult(null)
    setError('')
  }

  const start = async () => {
    setError('')
    try {
      const model = await extraction.run({ doc: item.doc }, { ocr, langs: OCR_FOR[source] ?? 'spa+eng', images: true })
      if (countChars(model) === 0) {
        setError('No se ha encontrado texto para traducir en este PDF.')
        return
      }
      setTranslating(0)
      const translated = await translateDocument(model, { source, target, onProgress: setTranslating })
      setResult(translated)
    } catch (err) {
      if (err?.name !== 'AbortError') setError(errorMessage(err, 'No se pudo traducir el documento. Inténtalo de nuevo.'))
    } finally {
      setTranslating(null)
    }
  }

  const busy = extraction.busy || translating !== null
  const busyLabel = translating !== null ? `Traduciendo… ${Math.round(translating * 100)} %` : extractionLabel(extraction.progress)
  const languageOptions = (languages ?? []).map((l) => ({ value: l.code, label: l.name }))

  return (
    <div>
      {!item && !loading && <FileDropzone kinds={['pdf']} maxSize={100 * MB} onFiles={([f]) => load(f)} title="Elige o arrastra el PDF que quieres traducir" />}
      {loading && <Spinner label="Abriendo el PDF…" />}
      <ErrorNote className="mt-3">{loadError}</ErrorNote>

      {item && (
        <>
          <PdfFileHeader item={item} onClear={reset} />
          {result ? (
            <DocumentResult
              model={result}
              fileBase={`${baseName(item.name)}-${target}`}
              onReset={reset}
              language={LOCALE[target]}
              note="Traducción automática lista. Revísala antes de usarla en documentos importantes."
            />
          ) : (
            <>
              {languages === null && <Spinner label="Comprobando los idiomas disponibles…" />}
              {languages?.length === 0 && (
                <ErrorNote className="mt-5">La traducción no está disponible en este momento. Inténtalo más tarde.</ErrorNote>
              )}
              {languages?.length > 0 && (
                <div className="mt-5 grid gap-5 sm:grid-cols-[140px_1fr]">
                  <FileThumb source={item.bytes} kind="pdf" className="hidden sm:grid" />
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-end gap-3">
                      <SelectField className="min-w-40 flex-1" label="Idioma del PDF" options={languageOptions} value={source} onChange={(e) => setSource(e.target.value)} disabled={busy} />
                      <ArrowRight className="mb-3.5 h-5 w-5 text-slate-400" aria-hidden="true" />
                      <SelectField className="min-w-40 flex-1" label="Traducir a" options={targets} value={target} onChange={(e) => setTarget(e.target.value)} disabled={busy} />
                    </div>
                    <Checkbox checked={ocr} onChange={setOcr}>Reconocer texto en páginas escaneadas (OCR)</Checkbox>
                  </div>
                </div>
              )}

              <p className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
                <ServerCog className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                <span>
                  El texto se lee en tu navegador y solo el texto (no el PDF ni sus imágenes) se envía a nuestro servidor para
                  traducirlo, con conexión cifrada. Lo traducimos con nuestro propio sistema, sin servicios externos, y no se guarda.
                </span>
              </p>
              <ErrorNote className="mt-4">{error}</ErrorNote>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <ProcessButton icon={Languages} busy={busy} busyLabel={busyLabel} onClick={start} disabled={!languages?.length || !targets.length}>
                  Traducir PDF
                </ProcessButton>
                {extraction.busy && (
                  <button type="button" onClick={extraction.cancel} className="rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-100">
                    Cancelar
                  </button>
                )}
              </div>
            </>
          )}
        </>
      )}

      <ToolInfo
        sections={[
          {
            title: '¿Qué obtengo?',
            content: (
              <p>
                Un documento de Word con el texto traducido, organizado en títulos y párrafos, y con las imágenes del original.
                El diseño exacto del PDF (columnas, tablas, posiciones) no se conserva. También puedes copiar el texto o
                descargarlo como .txt.
              </p>
            ),
          },
          {
            title: '¿Qué calidad tiene la traducción?',
            content: (
              <p>
                Es una traducción automática: sirve para entender un documento o tener un primer borrador, pero puede contener
                errores. Para contratos o documentos oficiales, pide que la revise una persona.
              </p>
            ),
          },
          {
            title: 'Créditos',
            content: (
              <p>
                Traducción con modelos abiertos de{' '}
                <a href="https://github.com/argosopentech/argos-translate" target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 underline">Argos Translate</a>
                , basados en OPUS-MT (Tiedemann y Thottingal, Universidad de Helsinki), con licencia{' '}
                <a href="https://creativecommons.org/licenses/by/4.0/deed.es" target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 underline">CC BY 4.0</a>.
                Reconocimiento de texto con Tesseract (Apache 2.0).
              </p>
            ),
          },
          {
            title: 'Privacidad',
            content: (
              <p>
                El PDF no sale de tu navegador. Solo el texto extraído se envía a nuestro servidor, se traduce en memoria con
                modelos abiertos instalados en él y se descarta al responder: no usamos servicios de traducción de terceros.
              </p>
            ),
          },
        ]}
      />
    </div>
  )
}
