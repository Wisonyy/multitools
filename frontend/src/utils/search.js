/**
 * Normaliza un texto para comparar sin importar mayúsculas ni tildes.
 * "Calculadora de Préstamos" -> "calculadora de prestamos"
 */
export function normalizeText(text = '') {
  return text
    .toString()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

/**
 * Filtra herramientas por texto de búsqueda y categoría.
 * Busca en nombre, descripción y palabras clave. Todas las palabras
 * escritas deben aparecer (búsqueda "AND"), en cualquier orden.
 */
export function filterTools(tools, { query = '', category = 'todas' } = {}) {
  const terms = normalizeText(query).split(/\s+/).filter(Boolean)

  return tools.filter((tool) => {
    if (category !== 'todas' && tool.category !== category) return false
    if (terms.length === 0) return true

    const haystack = normalizeText(
      [tool.name, tool.description, ...(tool.keywords || [])].join(' '),
    )
    return terms.every((term) => haystack.includes(term))
  })
}
