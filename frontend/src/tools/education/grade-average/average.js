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
  { id: 'credits', label: 'Por créditos', help: 'Cada asignatura pesa según sus créditos u horas.' },
]

const round = (n, decimals = 2) => Math.round((n + Number.EPSILON) * 10 ** decimals) / 10 ** decimals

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
