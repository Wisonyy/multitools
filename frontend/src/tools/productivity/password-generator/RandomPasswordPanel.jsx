import { useCallback, useEffect, useState } from 'react'
import { LIMITS, estimateEntropy, generatePassword, validateOptions } from './passwordUtils.js'
import { Checkbox, GenerateActions, NumberSelect, PasswordList, StrengthMeter } from './PasswordParts.jsx'

const checkboxes = [
  { key: 'upper', label: 'Mayúsculas (A-Z)' },
  { key: 'lower', label: 'Minúsculas (a-z)' },
  { key: 'numbers', label: 'Números (0-9)' },
  { key: 'symbols', label: 'Símbolos (!@#$…)' },
  { key: 'excludeAmbiguous', label: 'Evitar caracteres confusos (I, l, 1, O, 0…)' },
]

/** Modo "Aleatoria": contraseñas 100 % al azar. */
export default function RandomPasswordPanel() {
  const [options, setOptions] = useState({
    length: 16, upper: true, lower: true, numbers: true, symbols: true, excludeAmbiguous: false,
  })
  const [lengthText, setLengthText] = useState('16')
  const [count, setCount] = useState(1)
  const [passwords, setPasswords] = useState([])

  const error = validateOptions(options)

  const generate = useCallback(() => {
    if (validateOptions(options)) return setPasswords([])
    setPasswords(Array.from({ length: count }, () => generatePassword(options)))
  }, [options, count])

  // Se genera automáticamente al abrir y al cambiar cualquier opción
  useEffect(() => {
    generate()
  }, [generate])

  const setLength = (n) => {
    const clamped = Math.min(LIMITS.maxLength, Math.max(LIMITS.minLength, Math.round(n) || LIMITS.minLength))
    setOptions((o) => ({ ...o, length: clamped }))
    setLengthText(String(clamped))
  }

  return (
    <div>
      {error ? (
        <p className="rounded-xl bg-rose-50 px-4 py-4 text-center text-sm text-rose-700 ring-1 ring-rose-200" role="alert">{error}</p>
      ) : (
        <>
          <PasswordList passwords={passwords} />
          <StrengthMeter bits={estimateEntropy(options)} />
          <GenerateActions onGenerate={generate} passwords={passwords} />
        </>
      )}

      <fieldset className="mt-8 rounded-2xl p-5 ring-1 ring-slate-200">
        <legend className="px-1 text-sm font-semibold text-slate-900">Opciones</legend>

        <div className="flex items-center justify-between gap-4">
          <label htmlFor="pw-length" className="text-sm font-medium text-slate-700">Longitud</label>
          <input
            type="number"
            inputMode="numeric"
            min={LIMITS.minLength}
            max={LIMITS.maxLength}
            value={lengthText}
            onChange={(e) => {
              setLengthText(e.target.value)
              const n = Number(e.target.value)
              if (Number.isInteger(n) && n >= LIMITS.minLength && n <= LIMITS.maxLength) setOptions((o) => ({ ...o, length: n }))
            }}
            onBlur={() => setLength(Number(lengthText))}
            className="w-20 rounded-lg border border-slate-200 px-3 py-1.5 text-center outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
            aria-label="Longitud en caracteres"
          />
        </div>
        <input
          id="pw-length"
          type="range"
          min={LIMITS.minLength}
          max={64}
          value={Math.min(options.length, 64)}
          onChange={(e) => setLength(Number(e.target.value))}
          className="mt-3 w-full accent-brand-600"
        />
        <p className="mt-1 text-xs text-slate-500">Recomendado: 16 o más. Puedes escribir hasta {LIMITS.maxLength}.</p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {checkboxes.map(({ key, label }) => (
            <Checkbox
              key={key}
              checked={options[key]}
              onChange={(checked) => setOptions((o) => ({ ...o, [key]: checked }))}
              className={key === 'excludeAmbiguous' ? 'sm:col-span-2' : ''}
            >
              {label}
            </Checkbox>
          ))}
        </div>

        <div className="mt-5">
          <NumberSelect id="pw-count" label="Cantidad" value={count} onChange={setCount} from={1} to={LIMITS.maxCount} />
        </div>
      </fieldset>
    </div>
  )
}
