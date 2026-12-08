import { useCallback, useEffect, useMemo, useState } from 'react'
import { Lightbulb, TriangleAlert } from 'lucide-react'
import Field from '../../../components/ui/Field.jsx'
import { CUSTOM_LIMITS, estimateCustomEntropy, generateCustomPassword, parseWords, validateWords } from './customPasswordUtils.js'
import { Checkbox, GenerateActions, NumberSelect, PasswordList, StrengthMeter } from './PasswordParts.jsx'

const SUGGESTIONS = 5

/** Modo "Con tus palabras": contraseñas memorables con elementos aleatorios. */
export default function CustomPasswordPanel() {
  const [text, setText] = useState('')
  const [options, setOptions] = useState({ digits: 4, symbols: 2, randomCase: true, leet: true })
  const [passwords, setPasswords] = useState([])

  const words = useMemo(() => parseWords(text), [text])
  const { error, warnings } = validateWords(words)
  const set = (key) => (value) => setOptions((o) => ({ ...o, [key]: value }))

  const generate = useCallback(() => {
    if (validateWords(words).error) return setPasswords([])
    setPasswords(Array.from({ length: SUGGESTIONS }, () => generateCustomPassword(words, options)))
  }, [words, options])

  useEffect(() => {
    generate()
  }, [generate])

  return (
    <div>
      <Field
        label="Tus palabras"
        type="text"
        autoComplete="off"
        spellCheck={false}
        maxLength={160}
        placeholder="Ej. luna pizza viaje"
        value={text}
        onChange={(e) => setText(e.target.value)}
        error={text.trim() ? error : null}
        hint={`Sepáralas con espacios. Hasta ${CUSTOM_LIMITS.maxWords} palabras. Las tildes y la ñ se convierten (á→a, ñ→n) para que funcione en cualquier web.`}
      />

      {warnings.map((w) => (
        <p key={w} className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200" role="status">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {w}
        </p>
      ))}

      <div className="mt-6">
        {passwords.length > 0 ? (
          <>
            <p className="mb-2 text-sm font-medium text-slate-500">Elige la que más te guste:</p>
            <PasswordList passwords={passwords} />
            <StrengthMeter bits={estimateCustomEntropy(words, options)} note="(solo cuenta la parte aleatoria)" />
            <GenerateActions onGenerate={generate} passwords={passwords} />
          </>
        ) : (
          !(text.trim() && error) && (
            <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
              Escribe una o varias palabras fáciles de recordar para ti y te propondremos contraseñas seguras con ellas.
            </p>
          )
        )}
      </div>

      <fieldset className="mt-8 rounded-2xl p-5 ring-1 ring-slate-200">
        <legend className="px-1 text-sm font-semibold text-slate-900">Opciones</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberSelect id="cp-digits" label="Números al azar" value={options.digits} onChange={set('digits')} from={0} to={CUSTOM_LIMITS.maxDigits} />
          <NumberSelect id="cp-symbols" label="Símbolos al azar" value={options.symbols} onChange={set('symbols')} from={0} to={CUSTOM_LIMITS.maxSymbols} />
          <Checkbox checked={options.randomCase} onChange={set('randomCase')}>Mezclar mayúsculas y minúsculas</Checkbox>
          <Checkbox checked={options.leet} onChange={set('leet')}>Cambiar letras por números (a→4, o→0…)</Checkbox>
        </div>
      </fieldset>

      <p className="mt-4 flex items-start gap-2 text-sm text-slate-500">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
        Consejo: usa palabras que te gusten pero que no tengan relación evidente contigo. Evita tu nombre, el de tu mascota o
        fechas importantes: son lo primero que prueba un atacante.
      </p>
    </div>
  )
}
