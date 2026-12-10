/**
 * Generador de referencias y citas en estilo APA, 7.ª edición.
 *
 * Una referencia se devuelve como lista de trozos { text, italic } para poder mostrarla
 * con cursivas, copiarla con formato (HTML) o como texto plano, y exportarla a Word.
 *
 * lang 'es' sigue la adaptación al español de las normas (y, s.f., 2.ª ed., «En»);
 * lang 'en' sigue el manual original (&, n.d., 2nd ed., «In»).
 */

export const SOURCE_TYPES = [
  { id: 'book', label: 'Libro' },
  { id: 'chapter', label: 'Capítulo de libro' },
  { id: 'article', label: 'Artículo de revista' },
  { id: 'web', label: 'Página web' },
]

const WORDS = {
  es: { and: 'y', noDate: 's.f.', in: 'En', ed: 'Ed.', eds: 'Eds.', pp: 'pp.', p: 'p.', edition: (n) => `${n}.ª ed.` },
  en: { and: '&', noDate: 'n.d.', in: 'In', ed: 'Ed.', eds: 'Eds.', pp: 'pp.', p: 'p.', edition: (n) => `${n}${ordinalSuffix(n)} ed.` },
}

const MONTHS = {
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
}

function ordinalSuffix(n) {
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 13) return 'th'
  return { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th'
}

const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim()

/** Añade punto final salvo que ya termine en signo de puntuación. */
export function withPeriod(text) {
  const t = clean(text)
  return !t || /[.?!]$/.test(t) ? t : `${t}.`
}

/** «Gabriel José» → «G. J.»; «Jean-Paul» → «J.-P.» */
export function initials(firstNames) {
  return clean(firstNames)
    .split(' ')
    .filter(Boolean)
    .map((name) =>
      name
        .split('-')
        .map((part) => (part ? `${part[0].toLocaleUpperCase('es')}.` : ''))
        .join('-'),
    )
    .join(' ')
}

/** Autor tal como aparece en la lista de referencias: «García Márquez, G.» u organización. */
export function referenceName(author) {
  if (author.type === 'group') return clean(author.name)
  const last = clean(author.last)
  const first = initials(author.first)
  return first ? `${last}, ${first}` : last
}

const validAuthors = (authors = []) => authors.filter((a) => (a.type === 'group' ? clean(a.name) : clean(a.last)))

/** Lista de autores para la referencia (reglas de APA 7: hasta 20 autores; con 21 o más, 19 + … + el último). */
export function formatAuthorList(authors, lang = 'es') {
  const names = validAuthors(authors).map(referenceName)
  const { and } = WORDS[lang]
  if (names.length === 0) return ''
  if (names.length === 1) return names[0]
  if (names.length === 2) return lang === 'en' ? `${names[0]}, & ${names[1]}` : `${names[0]} y ${names[1]}`
  if (names.length <= 20) {
    const head = names.slice(0, -1).join(', ')
    return lang === 'en' ? `${head}, & ${names.at(-1)}` : `${head} ${and} ${names.at(-1)}`
  }
  return `${names.slice(0, 19).join(', ')}, . . . ${names.at(-1)}`
}

/** «(2024)», «(s.f.)» o, para páginas web, «(2024, 5 de marzo)». */
export function formatDate({ year, month, day } = {}, lang = 'es') {
  const y = clean(year)
  if (!y) return `(${WORDS[lang].noDate})`
  const m = Number(month)
  if (!m) return `(${y})`
  const monthName = MONTHS[lang][m - 1]
  const d = Number(day)
  if (!d) return `(${y}, ${monthName})`
  return lang === 'en' ? `(${y}, ${monthName} ${d})` : `(${y}, ${d} de ${monthName})`
}

/** Normaliza un DOI a https://doi.org/10.xxxx/… Devuelve '' si no parece un DOI. */
export function normalizeDoi(input) {
  const match = clean(input).match(/(10\.\d{4,9}\/\S+)$/i)
  return match ? `https://doi.org/${match[1]}` : ''
}

/** «45-67» → «45–67» (APA usa la raya corta). */
const pageRange = (pages) => clean(pages).replace(/\s*[-‐‑–—]\s*/g, '–')

/** Enlace final: DOI si lo hay, si no la URL. */
function link(source) {
  const doi = normalizeDoi(source.doi)
  if (doi) return doi
  const url = clean(source.url)
  return /^https?:\/\//i.test(url) ? url : ''
}

function editorsText(editors, lang) {
  const list = validAuthors(editors)
  if (!list.length) return ''
  // Los editores van con la inicial delante: «G. García (Ed.)»
  const names = list.map((e) => (e.type === 'group' ? clean(e.name) : `${initials(e.first)} ${clean(e.last)}`.trim()))
  const { and, ed, eds } = WORDS[lang]
  const joined = names.length === 1 ? names[0] : names.length === 2 ? `${names[0]} ${and} ${names[1]}` : `${names.slice(0, -1).join(', ')}${lang === 'en' ? ',' : ''} ${and} ${names.at(-1)}`
  return `${joined} (${names.length === 1 ? ed : eds})`
}

const t = (text, italic = false) => ({ text, italic })
/** Punto tras un título, salvo que ya termine en ? o ! */
const endPunct = (title) => (/[.?!]$/.test(clean(title)) ? ' ' : '. ')

/**
 * Construye la referencia.
 * @param {object} source - { type, authors, year, month, day, title, edition, publisher,
 *   journal, volume, issue, pages, chapterTitle, bookTitle, editors, site, url, doi }
 * @returns {{ text: string, italic: boolean }[]}
 */
export function buildReference(source, lang = 'es') {
  const words = WORDS[lang]
  const authors = formatAuthorList(source.authors, lang)
  const date = formatDate(source.type === 'web' ? source : { year: source.year }, lang)
  const parts = []
  // El título del trabajo (en cursiva salvo artículos y capítulos, que forman parte de algo mayor)
  const workTitle = clean(source.type === 'chapter' ? source.chapterTitle : source.title)
  const italicTitle = source.type === 'book' || source.type === 'web'

  // Autor y fecha. Sin autor, el título ocupa su lugar.
  if (authors) {
    parts.push(t(`${withPeriod(authors)} ${date}. `))
  } else if (workTitle) {
    parts.push(t(withPeriod(workTitle), italicTitle), t(` ${date}. `))
  } else {
    parts.push(t(`${date}. `))
  }

  if (source.type === 'book') {
    const edition = Number(source.edition) > 1 ? `(${words.edition(Number(source.edition))})` : ''
    if (authors && workTitle) {
      parts.push(t(workTitle, true))
      parts.push(t(edition ? ` ${edition}. ` : endPunct(workTitle)))
    } else if (edition) {
      parts.push(t(`${edition}. `))
    }
    if (clean(source.publisher)) parts.push(t(`${withPeriod(source.publisher)} `))
  }

  if (source.type === 'chapter') {
    if (authors && workTitle) parts.push(t(`${withPeriod(workTitle)} `))
    const editors = editorsText(source.editors, lang)
    const pages = pageRange(source.pages)
    parts.push(t(`${words.in} ${editors ? `${editors}, ` : ''}`))
    if (clean(source.bookTitle)) parts.push(t(clean(source.bookTitle), true))
    const edition = Number(source.edition) > 1 ? words.edition(Number(source.edition)) : ''
    const extra = [edition, pages ? `${pages.includes('–') ? words.pp : words.p} ${pages}` : ''].filter(Boolean).join(', ')
    parts.push(t(`${extra ? ` (${extra})` : ''}. `))
    if (clean(source.publisher)) parts.push(t(`${withPeriod(source.publisher)} `))
  }

  if (source.type === 'article') {
    if (authors && workTitle) parts.push(t(`${withPeriod(workTitle)} `))
    const journal = clean(source.journal)
    const volume = clean(source.volume)
    const issue = clean(source.issue)
    const pages = pageRange(source.pages)
    if (journal) {
      parts.push(t(journal, true))
      if (volume) parts.push(t(', '), t(volume, true))
      if (issue) parts.push(t(`(${issue})`))
      if (pages) parts.push(t(`, ${pages}`))
      parts.push(t('. '))
    }
  }

  if (source.type === 'web') {
    if (authors && workTitle) parts.push(t(workTitle, true), t(endPunct(workTitle)))
    const site = clean(source.site)
    // Si el autor es el propio sitio, no se repite
    const authorIsSite = site && validAuthors(source.authors).some((a) => a.type === 'group' && clean(a.name).toLowerCase() === site.toLowerCase())
    if (site && !authorIsSite) parts.push(t(`${withPeriod(site)} `))
  }

  const url = link(source)
  if (url) parts.push(t(url))

  return mergeParts(parts)
}

/** Junta trozos contiguos con el mismo formato y quita espacios sobrantes. */
function mergeParts(parts) {
  const merged = []
  for (const part of parts) {
    if (!part.text) continue
    const last = merged.at(-1)
    if (last && last.italic === part.italic) last.text += part.text
    else merged.push({ ...part })
  }
  if (merged.length) merged[merged.length - 1].text = merged.at(-1).text.trimEnd()
  for (const p of merged) p.text = p.text.replace(/ {2,}/g, ' ')
  return merged
}

/**
 * Cita dentro del texto: parentética «(García y López, 2020)» y narrativa «García y López (2020)».
 * Devuelve trozos { text, italic } porque, sin autor, el título de un libro o web va en cursiva.
 */
export function buildInTextCitation(source, lang = 'es') {
  const list = validAuthors(source.authors)
  const year = clean(source.year) || WORDS[lang].noDate
  const surname = (a) => (a.type === 'group' ? clean(a.name) : clean(a.last))
  let who
  if (list.length === 0) {
    const title = clean(source.type === 'chapter' ? source.chapterTitle : source.title)
    who = source.type === 'book' || source.type === 'web' ? [t(title, true)] : [t(`«${title}»`)]
  } else if (list.length === 1) who = [t(surname(list[0]))]
  else if (list.length === 2) who = [t(`${surname(list[0])} ${WORDS[lang].and} ${surname(list[1])}`)]
  else who = [t(`${surname(list[0])} et al.`)]
  return {
    parenthetical: mergeParts([t('('), ...who, t(`, ${year})`)]),
    narrative: mergeParts([...who, t(` (${year})`)]),
  }
}

/** Texto plano de una referencia. */
export const referenceText = (parts) => parts.map((p) => p.text).join('')

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

/** HTML de una referencia (para copiar con cursivas a Word o Google Docs). */
export const referenceHtml = (parts) => parts.map((p) => (p.italic ? `<i>${escapeHtml(p.text)}</i>` : escapeHtml(p.text))).join('')

/** Ordena la lista de referencias alfabéticamente, como pide APA. */
export const sortReferences = (items) =>
  [...items].sort((a, b) => referenceText(a.parts).localeCompare(referenceText(b.parts), 'es', { sensitivity: 'base' }))

/** Comprueba los datos mínimos de cada tipo de fuente. Devuelve una lista de avisos. */
export function missingFields(source) {
  const missing = []
  const title = source.type === 'chapter' ? source.chapterTitle : source.title
  if (!clean(title)) missing.push(source.type === 'chapter' ? 'el título del capítulo' : 'el título')
  if (source.type === 'article' && !clean(source.journal)) missing.push('el nombre de la revista')
  if (source.type === 'chapter' && !clean(source.bookTitle)) missing.push('el título del libro')
  if (source.type === 'web' && !clean(source.url)) missing.push('la URL')
  if (source.doi && !normalizeDoi(source.doi)) missing.push('un DOI válido (empieza por 10.)')
  if (clean(source.year) && !/^\d{4}[a-z]?$/.test(clean(source.year))) missing.push('un año de 4 cifras')
  return missing
}
