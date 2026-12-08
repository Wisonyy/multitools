/**
 * Descarga un texto como archivo, generado en el navegador
 * (no pasa por ningún servidor).
 */
export function downloadTextFile(filename, content, mime = 'text/plain') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Convierte filas en CSV compatible con Excel en español:
 * separador ";" y BOM para que respete tildes.
 */
export function toCsv(headers, rows) {
  const escape = (v) => {
    const s = String(v ?? '')
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [headers, ...rows].map((r) => r.map(escape).join(';'))
  return '﻿' + lines.join('\r\n')
}

/** Descarga un recurso a partir de una URL (p. ej. una imagen en data:URL). */
export function downloadUrl(filename, url) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

/** Descarga datos binarios (p. ej. un PDF generado) como archivo. */
export function downloadBlob(filename, data, mime = 'application/octet-stream') {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime })
  const url = URL.createObjectURL(blob)
  downloadUrl(filename, url)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
