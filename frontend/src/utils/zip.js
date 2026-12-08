import { zipSync } from 'fflate'

/**
 * Empaqueta varios archivos en un ZIP (en el navegador).
 * Los PDF e imágenes ya están comprimidos, así que se guardan sin recomprimir (más rápido).
 * @param {{ name: string, data: Uint8Array }[]} files
 */
export function makeZip(files) {
  const entries = {}
  const used = new Set()
  for (const { name, data } of files) {
    let finalName = name
    let n = 2
    while (used.has(finalName)) finalName = name.replace(/(\.[^.]+)?$/, ` (${n++})$1`)
    used.add(finalName)
    entries[finalName] = [data, { level: 0 }]
  }
  return zipSync(entries)
}
