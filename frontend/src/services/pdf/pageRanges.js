/**
 * Interpreta rangos de páginas escritos por personas, p. ej. "1-3, 5, 8-".
 * Las páginas se numeran desde 1 para el usuario y desde 0 internamente.
 *
 * Devuelve { groups, error }: cada grupo es una lista de índices (base 0).
 *  - "1-3, 5"  → [[0,1,2], [4]]
 *  - "8-"      → desde la 8 hasta la última
 *  - "-3"      → de la 1 a la 3
 */
export function parseRanges(input, pageCount) {
  const text = String(input ?? '').trim()
  if (!text) return { groups: [], error: 'Escribe las páginas, por ejemplo: 1-3, 5' }
  if (!/^[\d\s,;\-–]+$/.test(text)) {
    return { groups: [], error: 'Usa solo números, guiones y comas. Ejemplo: 1-3, 5, 8-10' }
  }

  const groups = []
  for (const raw of text.split(/[,;]/)) {
    const part = raw.trim().replace('–', '-')
    if (!part) continue
    const match = part.match(/^(\d*)\s*-\s*(\d*)$/)
    let start
    let end
    if (match) {
      if (!match[1] && !match[2]) return { groups: [], error: `«${part}» no es un rango válido.` }
      start = match[1] ? Number(match[1]) : 1
      end = match[2] ? Number(match[2]) : pageCount
    } else if (/^\d+$/.test(part)) {
      start = end = Number(part)
    } else {
      return { groups: [], error: `«${part}» no es un rango válido.` }
    }
    if (start < 1 || end < 1) return { groups: [], error: 'Las páginas empiezan en 1.' }
    if (start > pageCount || end > pageCount) {
      return { groups: [], error: `El documento solo tiene ${pageCount} página${pageCount === 1 ? '' : 's'}.` }
    }
    if (start > end) return { groups: [], error: `En «${part}» el inicio es mayor que el final.` }
    groups.push(Array.from({ length: end - start + 1 }, (_, i) => start - 1 + i))
  }
  if (!groups.length) return { groups: [], error: 'Escribe al menos una página.' }
  return { groups, error: null }
}

/** Divide un documento en bloques fijos: cada `size` páginas. */
export function chunkPages(pageCount, size) {
  const groups = []
  for (let i = 0; i < pageCount; i += size) {
    groups.push(Array.from({ length: Math.min(size, pageCount - i) }, (_, j) => i + j))
  }
  return groups
}

/** [0,1,2,4] → "1-3, 5" (para mostrar al usuario). */
export function describePages(indices) {
  const parts = []
  let i = 0
  while (i < indices.length) {
    let j = i
    while (j + 1 < indices.length && indices[j + 1] === indices[j] + 1) j++
    parts.push(i === j ? `${indices[i] + 1}` : `${indices[i] + 1}-${indices[j] + 1}`)
    i = j + 1
  }
  return parts.join(', ')
}
