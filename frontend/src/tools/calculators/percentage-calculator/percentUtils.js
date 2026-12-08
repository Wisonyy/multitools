/**
 * Tipos de cálculo de la calculadora de porcentajes.
 * Cada modo define sus campos y una función compute() que recibe
 * los números ya validados y devuelve { value, unit, sentence, formula }
 * o lanza un Error con un mensaje comprensible.
 */
import { formatNumber as f } from '../../../utils/numbers.js'

export const modes = [
  {
    id: 'porcentaje-de',
    label: '% de un número',
    question: '¿Cuánto es el X % de Y?',
    fields: [
      { key: 'percent', label: 'Porcentaje', suffix: '%', placeholder: '15' },
      { key: 'number', label: 'De la cantidad', placeholder: '200' },
    ],
    compute: ({ percent, number }) => {
      const value = (percent / 100) * number
      return {
        value,
        sentence: `El ${f(percent)} % de ${f(number)} es ${f(value)}`,
        formula: `${f(percent)} ÷ 100 × ${f(number)} = ${f(value)}`,
      }
    },
  },
  {
    id: 'que-porcentaje',
    label: '¿Qué % es?',
    question: '¿Qué porcentaje es X de Y?',
    fields: [
      { key: 'part', label: 'La cantidad', placeholder: '30' },
      { key: 'total', label: 'Respecto al total', placeholder: '200' },
    ],
    compute: ({ part, total }) => {
      if (total === 0) throw new Error('El total no puede ser 0 (no se puede dividir entre cero).')
      const value = (part / total) * 100
      return {
        value,
        unit: '%',
        sentence: `${f(part)} es el ${f(value)} % de ${f(total)}`,
        formula: `${f(part)} ÷ ${f(total)} × 100 = ${f(value)} %`,
      }
    },
  },
  {
    id: 'aumento',
    label: 'Aumentar %',
    question: '¿Cuánto es Y más un X %?',
    fields: [
      { key: 'number', label: 'Cantidad inicial', placeholder: '200' },
      { key: 'percent', label: 'Aumento', suffix: '%', placeholder: '21' },
    ],
    compute: ({ number, percent }) => {
      const diff = (number * percent) / 100
      const value = number + diff
      return {
        value,
        sentence: `${f(number)} + ${f(percent)} % = ${f(value)} (aumento de ${f(diff)})`,
        formula: `${f(number)} × (1 + ${f(percent)} ÷ 100) = ${f(value)}`,
      }
    },
  },
  {
    id: 'descuento',
    label: 'Descontar %',
    question: '¿Cuánto queda tras un descuento del X %?',
    fields: [
      { key: 'number', label: 'Precio original', placeholder: '80' },
      { key: 'percent', label: 'Descuento', suffix: '%', placeholder: '25' },
    ],
    compute: ({ number, percent }) => {
      const diff = (number * percent) / 100
      const value = number - diff
      return {
        value,
        sentence: `${f(number)} − ${f(percent)} % = ${f(value)} (ahorras ${f(diff)})`,
        formula: `${f(number)} × (1 − ${f(percent)} ÷ 100) = ${f(value)}`,
      }
    },
  },
  {
    id: 'variacion',
    label: 'Variación %',
    question: '¿En qué porcentaje cambió un valor?',
    fields: [
      { key: 'from', label: 'Valor inicial', placeholder: '50' },
      { key: 'to', label: 'Valor final', placeholder: '65' },
    ],
    compute: ({ from, to }) => {
      if (from === 0) throw new Error('El valor inicial no puede ser 0 (no se puede calcular la variación).')
      const value = ((to - from) / Math.abs(from)) * 100
      const kind = value > 0 ? 'un aumento' : value < 0 ? 'una disminución' : 'ningún cambio'
      return {
        value,
        unit: '%',
        sentence:
          value === 0
            ? `De ${f(from)} a ${f(to)} no hay ningún cambio`
            : `De ${f(from)} a ${f(to)} hay ${kind} del ${f(Math.abs(value))} %`,
        formula: `(${f(to)} − ${f(from)}) ÷ |${f(from)}| × 100 = ${f(value)} %`,
      }
    },
  },
]

export const getMode = (id) => modes.find((m) => m.id === id) || modes[0]
