/**
 * Definición de magnitudes y unidades.
 * Cada unidad lineal tiene un "factor": cuántas unidades base equivale 1 unidad.
 * Ej.: en longitud la base es el metro, y 1 km = 1000 m -> factor 1000.
 * La temperatura no es lineal, así que usa funciones toBase / fromBase (base: °C).
 * Para añadir una unidad nueva basta con agregar una línea.
 */
export const quantities = [
  {
    id: 'longitud',
    name: 'Longitud',
    defaults: ['km', 'mi'],
    units: [
      { id: 'mm', name: 'Milímetros', symbol: 'mm', factor: 0.001 },
      { id: 'cm', name: 'Centímetros', symbol: 'cm', factor: 0.01 },
      { id: 'm', name: 'Metros', symbol: 'm', factor: 1 },
      { id: 'km', name: 'Kilómetros', symbol: 'km', factor: 1000 },
      { id: 'in', name: 'Pulgadas', symbol: 'in', factor: 0.0254 },
      { id: 'ft', name: 'Pies', symbol: 'ft', factor: 0.3048 },
      { id: 'yd', name: 'Yardas', symbol: 'yd', factor: 0.9144 },
      { id: 'mi', name: 'Millas', symbol: 'mi', factor: 1609.344 },
      { id: 'nmi', name: 'Millas náuticas', symbol: 'nmi', factor: 1852 },
    ],
  },
  {
    id: 'peso',
    name: 'Peso',
    defaults: ['kg', 'lb'],
    units: [
      { id: 'mg', name: 'Miligramos', symbol: 'mg', factor: 1e-6 },
      { id: 'g', name: 'Gramos', symbol: 'g', factor: 0.001 },
      { id: 'kg', name: 'Kilogramos', symbol: 'kg', factor: 1 },
      { id: 't', name: 'Toneladas', symbol: 't', factor: 1000 },
      { id: 'oz', name: 'Onzas', symbol: 'oz', factor: 0.028349523125 },
      { id: 'lb', name: 'Libras', symbol: 'lb', factor: 0.45359237 },
      { id: 'st', name: 'Stones', symbol: 'st', factor: 6.35029318 },
    ],
  },
  {
    id: 'temperatura',
    name: 'Temperatura',
    defaults: ['c', 'f'],
    allowNegative: true,
    units: [
      { id: 'c', name: 'Grados Celsius', symbol: '°C', toBase: (v) => v, fromBase: (c) => c, min: -273.15 },
      { id: 'f', name: 'Grados Fahrenheit', symbol: '°F', toBase: (v) => ((v - 32) * 5) / 9, fromBase: (c) => (c * 9) / 5 + 32, min: -459.67 },
      { id: 'k', name: 'Kelvin', symbol: 'K', toBase: (v) => v - 273.15, fromBase: (c) => c + 273.15, min: 0 },
    ],
  },
  {
    id: 'volumen',
    name: 'Volumen',
    defaults: ['l', 'gal'],
    units: [
      { id: 'ml', name: 'Mililitros', symbol: 'ml', factor: 0.001 },
      { id: 'cl', name: 'Centilitros', symbol: 'cl', factor: 0.01 },
      { id: 'l', name: 'Litros', symbol: 'l', factor: 1 },
      { id: 'm3', name: 'Metros cúbicos', symbol: 'm³', factor: 1000 },
      { id: 'tsp', name: 'Cucharaditas (EE. UU.)', symbol: 'tsp', factor: 0.00492892159375 },
      { id: 'tbsp', name: 'Cucharadas (EE. UU.)', symbol: 'tbsp', factor: 0.01478676478125 },
      { id: 'floz', name: 'Onzas líquidas (EE. UU.)', symbol: 'fl oz', factor: 0.0295735295625 },
      { id: 'cup', name: 'Tazas (EE. UU.)', symbol: 'taza', factor: 0.2365882365 },
      { id: 'pt', name: 'Pintas (EE. UU.)', symbol: 'pt', factor: 0.473176473 },
      { id: 'gal', name: 'Galones (EE. UU.)', symbol: 'gal', factor: 3.785411784 },
      { id: 'galuk', name: 'Galones (Reino Unido)', symbol: 'gal UK', factor: 4.54609 },
    ],
  },
  {
    id: 'area',
    name: 'Área',
    defaults: ['m2', 'ft2'],
    units: [
      { id: 'cm2', name: 'Centímetros cuadrados', symbol: 'cm²', factor: 1e-4 },
      { id: 'm2', name: 'Metros cuadrados', symbol: 'm²', factor: 1 },
      { id: 'ha', name: 'Hectáreas', symbol: 'ha', factor: 1e4 },
      { id: 'km2', name: 'Kilómetros cuadrados', symbol: 'km²', factor: 1e6 },
      { id: 'in2', name: 'Pulgadas cuadradas', symbol: 'in²', factor: 0.00064516 },
      { id: 'ft2', name: 'Pies cuadrados', symbol: 'ft²', factor: 0.09290304 },
      { id: 'yd2', name: 'Yardas cuadradas', symbol: 'yd²', factor: 0.83612736 },
      { id: 'acre', name: 'Acres', symbol: 'ac', factor: 4046.8564224 },
      { id: 'mi2', name: 'Millas cuadradas', symbol: 'mi²', factor: 2589988.110336 },
    ],
  },
  {
    id: 'velocidad',
    name: 'Velocidad',
    defaults: ['kmh', 'mph'],
    units: [
      { id: 'ms', name: 'Metros por segundo', symbol: 'm/s', factor: 1 },
      { id: 'kmh', name: 'Kilómetros por hora', symbol: 'km/h', factor: 1 / 3.6 },
      { id: 'mph', name: 'Millas por hora', symbol: 'mph', factor: 0.44704 },
      { id: 'kn', name: 'Nudos', symbol: 'kn', factor: 1852 / 3600 },
      { id: 'fts', name: 'Pies por segundo', symbol: 'ft/s', factor: 0.3048 },
    ],
  },
  {
    id: 'tiempo',
    name: 'Tiempo',
    defaults: ['h', 'min'],
    units: [
      { id: 'ms', name: 'Milisegundos', symbol: 'ms', factor: 0.001 },
      { id: 's', name: 'Segundos', symbol: 's', factor: 1 },
      { id: 'min', name: 'Minutos', symbol: 'min', factor: 60 },
      { id: 'h', name: 'Horas', symbol: 'h', factor: 3600 },
      { id: 'd', name: 'Días', symbol: 'd', factor: 86400 },
      { id: 'wk', name: 'Semanas', symbol: 'sem', factor: 604800 },
      { id: 'mo', name: 'Meses (promedio)', symbol: 'mes', factor: 2629800 },
      { id: 'yr', name: 'Años (365,25 días)', symbol: 'año', factor: 31557600 },
    ],
  },
  {
    id: 'datos',
    name: 'Datos',
    defaults: ['GB', 'MB'],
    units: [
      { id: 'bit', name: 'Bits', symbol: 'bit', factor: 1 / 8 },
      { id: 'B', name: 'Bytes', symbol: 'B', factor: 1 },
      { id: 'KB', name: 'Kilobytes', symbol: 'KB', factor: 1e3 },
      { id: 'MB', name: 'Megabytes', symbol: 'MB', factor: 1e6 },
      { id: 'GB', name: 'Gigabytes', symbol: 'GB', factor: 1e9 },
      { id: 'TB', name: 'Terabytes', symbol: 'TB', factor: 1e12 },
      { id: 'KiB', name: 'Kibibytes', symbol: 'KiB', factor: 1024 },
      { id: 'MiB', name: 'Mebibytes', symbol: 'MiB', factor: 1024 ** 2 },
      { id: 'GiB', name: 'Gibibytes', symbol: 'GiB', factor: 1024 ** 3 },
      { id: 'TiB', name: 'Tebibytes', symbol: 'TiB', factor: 1024 ** 4 },
    ],
  },
]

export const getQuantity = (id) => quantities.find((q) => q.id === id) || quantities[0]
export const getUnit = (quantity, unitId) => quantity.units.find((u) => u.id === unitId) || quantity.units[0]

const toBase = (unit, v) => (unit.toBase ? unit.toBase(v) : v * unit.factor)
const fromBase = (unit, v) => (unit.fromBase ? unit.fromBase(v) : v / unit.factor)

/** Convierte un valor de una unidad a otra de la misma magnitud. */
export function convert(value, fromUnit, toUnit) {
  if (fromUnit === toUnit) return value
  return fromBase(toUnit, toBase(fromUnit, value))
}

/** Devuelve un mensaje de error si el valor no tiene sentido físico, o null. */
export function validateValue(value, quantity, unit) {
  if (Math.abs(value) > 1e18) return 'El número es demasiado grande.'
  if (unit.min !== undefined && value < unit.min) {
    return `No existe una temperatura inferior al cero absoluto (${String(unit.min).replace('.', ',')} ${unit.symbol}).`
  }
  if (!quantity.allowNegative && value < 0) return 'El valor no puede ser negativo.'
  return null
}
