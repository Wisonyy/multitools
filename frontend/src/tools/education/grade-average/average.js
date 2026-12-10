/**
 * Cálculo del promedio de notas: simple, ponderado por porcentajes o por créditos,
 * y la nota necesaria en lo que queda para llegar a un objetivo.
 */
import { parseNumber } from '../../../utils/numbers.js'

/** Escalas de notas habituales. `pass` es la nota mínima para aprobar (editable por el usuario). */
export const SCALES = [
  { id: '0-10', label: 'De 0 a 10', min: 0, max: 10, pass: 5 },
  { id: '1-10', label: 'De 1 a 10', min: 1, max: 10, pass: 6 },
  { id: '0-20', label: 'De 0 a 20', min: 0, max: 20, pass: 11 },
  { id: '0-100', label: 'De 0 a 100', min: 0, max: 100, pass: 60 },
  { id: '1-7', label: 'De 1 a 7', min: 1, max: 7, pass: 4 },
  { id: '0-5', label: 'De 0 a 5', min: 0, max: 5, pass: 3 },
]

export const MODES = [
  { id: 'simple', label: 'Simple', help: 'Todas las notas valen lo mismo.' },
  { id: 'percent', label: 'Por porcentajes', help: 'Cada nota vale un % de la nota final (exámenes, trabajos…).' },
  { id: 'units', label: 'Por unidades', help: 'Como en el sílabo: cada unidad vale un % y dentro tiene sus evaluaciones (examen, prácticas, trabajos…).' },
  { id: 'credits', label: 'Ponderado del ciclo', help: 'La nota final de cada curso multiplicada por sus créditos. Puedes sumar tu acumulado de ciclos anteriores.' },
]

export const round = (n, decimals = 2) => Math.round((n + Number.EPSILON) * 10 ** decimals) / 10 ** decimals

/**
 * @param {{ grade: string, weight: string }[]} rows - textos tal como los escribe el usuario
 * @param {{ mode: 'simple'|'percent'|'credits', min: number, max: number, target?: number }} options
 * @returns {{
 *   errors: Record<number, { grade?: string, weight?: string }>, error?: string,
 *   count: number, average: number|null, weightUsed: number,
 *   final?: number, needed?: { value: number, status: 'ok'|'done'|'impossible' } | null
 * }}
 */
export function computeAverage(rows, { mode = 'simple', min = 0, max = 10, target } = {}) {
  const errors = {}
  const valid = []
  rows.forEach((row, i) => {
    const grade = parseNumber(row.grade)
    const weight = mode === 'simple' ? 1 : parseNumber(row.weight)
    const rowErrors = {}
    if (grade === null && (mode === 'simple' || weight === null)) return // fila vacía
    if (grade === null || Number.isNaN(grade)) rowErrors.grade = 'Escribe la nota.'
    else if (grade < min || grade > max) rowErrors.grade = `Debe estar entre ${min} y ${max}.`
    if (mode !== 'simple') {
      if (weight === null || Number.isNaN(weight)) rowErrors.weight = mode === 'percent' ? 'Escribe el %.' : 'Escribe los créditos.'
      else if (weight <= 0) rowErrors.weight = 'Debe ser mayor que 0.'
      else if (mode === 'percent' && weight > 100) rowErrors.weight = 'Máximo 100 %.'
    }
    if (Object.keys(rowErrors).length) errors[i] = rowErrors
    else valid.push({ grade, weight })
  })

  const weightUsed = valid.reduce((s, r) => s + r.weight, 0)
  const result = { errors, count: valid.length, average: null, weightUsed }
  if (!valid.length) return result
  if (mode === 'percent' && weightUsed > 100.0001) return { ...result, error: `Los porcentajes suman ${round(weightUsed)} %: no pueden pasar de 100 %.` }

  const points = valid.reduce((s, r) => s + r.grade * r.weight, 0)
  result.average = round(points / weightUsed)

  if (mode === 'percent') {
    // Lo que ya está «asegurado» de la nota final (si en lo que falta sacara la nota mínima)
    const remaining = 100 - weightUsed
    result.final = remaining < 0.0001 ? round(points / 100) : null
    if (target !== undefined && Number.isFinite(target) && remaining > 0.0001) {
      const value = (target * 100 - points) / remaining
      const status = value > max ? 'impossible' : value <= min ? 'done' : 'ok'
      result.needed = { value: round(Math.max(min, value)), status, remaining: round(remaining) }
    }
  }
  return result
}

/** ¿Aprueba con esa nota? */
export const passes = (grade, pass) => grade !== null && Number.isFinite(pass) && round(grade) >= pass

/** Redondeo a entero con 0,5 hacia arriba (10,5 → 11; 10,49 → 10). */
export const roundHalfUp = (n) => Math.floor(round(n, 2) + 0.5)

/** Nota que hay que alcanzar sin redondear para aprobar: con redondeo, medio punto menos. */
export const effectiveTarget = (pass, rounding) => (rounding ? pass - 0.5 : pass)

/**
 * Nota de un curso organizado por unidades, como en muchos sílabos universitarios.
 * Cada unidad vale un % de la nota final; dentro, cada evaluación vale un % de la unidad.
 * Una evaluación con % pero sin nota se considera pendiente.
 * @param {{ weight: string, evals: { grade: string, weight: string }[] }[]} units
 */
export function computeUnits(units, { min = 0, max = 20, target } = {}) {
  const errors = {} // errors[u] = { weight?, sum?, evals: { [e]: { grade?, weight? } } }
  let unitTotal = 0
  let points = 0 // suma de nota × % efectivo sobre la nota final
  let evaluated = 0 // % de la nota final que ya tiene nota
  const unitResults = []

  units.forEach((unit, u) => {
    const unitErrors = { evals: {} }
    const unitWeight = parseNumber(unit.weight)
    if (unitWeight === null || Number.isNaN(unitWeight)) unitErrors.weight = 'Escribe el %.'
    else if (unitWeight <= 0 || unitWeight > 100) unitErrors.weight = 'Entre 0 y 100 %.'

    let evalTotal = 0
    let unitPoints = 0
    let unitWeighted = 0
    unit.evals.forEach((ev, e) => {
      const grade = parseNumber(ev.grade)
      const weight = parseNumber(ev.weight)
      if (grade === null && weight === null) return
      const evErrors = {}
      if (weight === null || Number.isNaN(weight)) evErrors.weight = 'Escribe el %.'
      else if (weight <= 0 || weight > 100) evErrors.weight = 'Entre 0 y 100 %.'
      if (grade !== null && (Number.isNaN(grade) || grade < min || grade > max)) evErrors.grade = `Entre ${min} y ${max}.`
      if (Object.keys(evErrors).length) {
        unitErrors.evals[e] = evErrors
        return
      }
      evalTotal += weight
      if (grade !== null) {
        unitPoints += grade * weight
        unitWeighted += weight
      }
    })
    if (evalTotal > 100.0001) unitErrors.sum = `Las evaluaciones de esta unidad suman ${round(evalTotal)} %: no pueden pasar de 100 %.`

    const hasErrors = unitErrors.weight || unitErrors.sum || Object.keys(unitErrors.evals).length
    if (hasErrors) errors[u] = unitErrors
    unitResults.push({
      average: unitWeighted ? round(unitPoints / unitWeighted) : null,
      evaluated: round(unitWeighted),
      complete: Math.abs(unitWeighted - 100) < 0.0001,
    })
    if (!hasErrors && !unitErrors.weight) {
      unitTotal += unitWeight
      points += (unitPoints * unitWeight) / 100
      evaluated += (unitWeighted * unitWeight) / 100
    }
  })

  const result = { errors, units: unitResults, average: null, evaluated: round(evaluated), final: null, needed: null }
  if (Object.keys(errors).length) return result
  if (unitTotal > 100.0001) return { ...result, error: `Las unidades suman ${round(unitTotal)} %: no pueden pasar de 100 %.` }
  if (evaluated < 0.0001) return result

  result.average = round(points / evaluated)
  const remaining = 100 - evaluated
  if (remaining < 0.0001) result.final = round(points / 100)
  else if (target !== undefined && Number.isFinite(target)) {
    const value = (target * 100 - points) / remaining
    const status = value > max ? 'impossible' : value <= min ? 'done' : 'ok'
    result.needed = { value: round(Math.max(min, value)), status, remaining: round(remaining) }
  }
  if (unitTotal < 99.9999) result.warning = `Las unidades suman ${round(unitTotal)} %. Revisa el sílabo: normalmente suman 100 %.`
  return result
}

/**
 * Promedio ponderado acumulado: junta el del ciclo actual con el de ciclos anteriores.
 * @param {{ average: string, credits: string }} previous - promedio y créditos acumulados antes
 * @param {{ average: number|null, weightUsed: number }} cycle - resultado de computeAverage en modo créditos
 */
export function computeCumulative(previous, cycle, { min = 0, max = 20 } = {}) {
  const avg = parseNumber(previous.average)
  const credits = parseNumber(previous.credits)
  if (avg === null && credits === null) return { value: null }
  const errors = {}
  if (avg === null || Number.isNaN(avg) || avg < min || avg > max) errors.average = `Entre ${min} y ${max}.`
  if (credits === null || Number.isNaN(credits) || credits <= 0) errors.credits = 'Debe ser mayor que 0.'
  if (Object.keys(errors).length || cycle.average === null) return { value: null, errors }
  const totalCredits = credits + cycle.weightUsed
  return { value: round((avg * credits + cycle.average * cycle.weightUsed) / totalCredits), credits: round(totalCredits), errors }
}
