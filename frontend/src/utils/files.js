/**
 * Utilidades para archivos subidos por el usuario.
 * Todo ocurre en el navegador: los archivos nunca se envían a un servidor
 * y nunca se ejecutan; solo se leen sus bytes.
 */

export const MB = 1024 * 1024

/** Tipos admitidos, detectados por su contenido ("firma mágica"), no por el nombre. */
export const FILE_KINDS = {
  pdf: { label: 'PDF', mime: 'application/pdf', ext: '.pdf' },
  jpeg: { label: 'JPG', mime: 'image/jpeg', ext: '.jpg,.jpeg' },
  png: { label: 'PNG', mime: 'image/png', ext: '.png' },
}

/** 1536 → "1,5 KB". */
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let i = 0
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024
    i++
  }
  return `${value.toLocaleString('es-ES', { maximumFractionDigits: value < 10 ? 1 : 0 })} ${units[i]}`
}

/**
 * Detecta el tipo real a partir de los primeros bytes.
 * Los PDF pueden tener algo de "basura" antes de %PDF-, así que lo buscamos en el primer KB.
 */
export function detectFileKind(bytes) {
  if (!bytes || bytes.length < 4) return null
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg'
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png'
  const limit = Math.min(bytes.length - 5, 1024)
  for (let i = 0; i <= limit; i++) {
    // "%PDF-"
    if (bytes[i] === 0x25 && bytes[i + 1] === 0x50 && bytes[i + 2] === 0x44 && bytes[i + 3] === 0x46 && bytes[i + 4] === 0x2d) {
      return 'pdf'
    }
  }
  return null
}

/** Nombre sin extensión y sin caracteres problemáticos, para nombrar las descargas. */
export function baseName(filename, fallback = 'documento') {
  const name = String(filename || '')
    .replace(/\.[^.]+$/, '')
    .replace(/[\\/:*?"<>|]+/g, '')
    .trim()
  return name.slice(0, 80) || fallback
}

/**
 * Valida una lista de archivos (File) y devuelve los aceptados y los errores.
 * @param {File[]} files
 * @param {{ kinds: string[], maxSize: number, maxFiles: number, current?: number }} rules
 */
export async function validateFiles(files, { kinds, maxSize, maxFiles, current = 0 }) {
  const accepted = []
  const errors = []
  const allowed = kinds.map((k) => FILE_KINDS[k].label).join(', ')

  for (const file of files) {
    if (current + accepted.length >= maxFiles) {
      errors.push(`Máximo ${maxFiles} archivo${maxFiles === 1 ? '' : 's'}: «${file.name}» no se añadió.`)
      continue
    }
    if (file.size === 0) {
      errors.push(`«${file.name}» está vacío.`)
      continue
    }
    if (file.size > maxSize) {
      errors.push(`«${file.name}» pesa ${formatBytes(file.size)}; el máximo es ${formatBytes(maxSize)}.`)
      continue
    }
    const header = new Uint8Array(await file.slice(0, 1100).arrayBuffer())
    const kind = detectFileKind(header)
    if (!kind || !kinds.includes(kind)) {
      errors.push(`«${file.name}» no es un archivo válido. Formatos admitidos: ${allowed}.`)
      continue
    }
    accepted.push({ id: crypto.randomUUID(), file, kind, name: file.name, size: file.size })
  }
  return { accepted, errors }
}

/** Mueve un elemento de una lista (para reordenar). Devuelve una copia. */
export function moveItem(list, from, to) {
  if (to < 0 || to >= list.length || from === to) return list
  const copy = [...list]
  const [item] = copy.splice(from, 1)
  copy.splice(to, 0, item)
  return copy
}
