/**
 * Utilidades para preparar la imagen de la firma (siempre PNG con fondo transparente).
 * Todo ocurre en un canvas del navegador: la imagen se vuelve a dibujar píxel a píxel,
 * así que no se conserva nada del archivo original (metadatos, ubicación, etc.).
 */

/** Recorta los bordes transparentes. Devuelve null si el canvas está vacío. */
export function trimCanvas(source, padding = 6) {
  const { width, height } = source
  const data = source.getContext('2d').getImageData(0, 0, width, height).data
  let top = height
  let left = width
  let right = -1
  let bottom = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
      }
    }
  }
  if (right < 0) return null
  left = Math.max(0, left - padding)
  top = Math.max(0, top - padding)
  right = Math.min(width - 1, right + padding)
  bottom = Math.min(height - 1, bottom + padding)
  const out = document.createElement('canvas')
  out.width = right - left + 1
  out.height = bottom - top + 1
  out.getContext('2d').drawImage(source, left, top, out.width, out.height, 0, 0, out.width, out.height)
  return out
}

/** Convierte un canvas en la firma lista para usar: { png, url, aspect } (aspect = alto / ancho). */
export async function canvasToSignature(canvas) {
  const trimmed = trimCanvas(canvas)
  if (!trimmed) return null
  const blob = await new Promise((resolve) => trimmed.toBlob(resolve, 'image/png'))
  if (!blob) return null
  return { png: new Uint8Array(await blob.arrayBuffer()), url: trimmed.toDataURL('image/png'), aspect: trimmed.height / trimmed.width }
}

/** Dibuja un nombre escrito con la fuente elegida. */
export function textToCanvas(text, font, color) {
  const size = 96
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  ctx.font = `${size}px ${font}`
  canvas.width = Math.ceil(ctx.measureText(text).width + size)
  canvas.height = Math.ceil(size * 1.8)
  ctx.font = `${size}px ${font}` // cambiar el tamaño del canvas reinicia el contexto
  ctx.fillStyle = color
  ctx.textBaseline = 'middle'
  ctx.fillText(text, size / 2, canvas.height / 2)
  return canvas
}

/**
 * Carga una foto o imagen de una firma. Con `removeWhite`, el papel blanco se vuelve transparente
 * para que la firma no tape el contenido del documento.
 */
export async function imageToCanvas(file, { removeWhite = true, maxSide = 1200 } = {}) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const ctx = canvas.getContext('2d')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  if (removeWhite) {
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const d = image.data
    for (let i = 0; i < d.length; i += 4) {
      const light = Math.min(d[i], d[i + 1], d[i + 2])
      // De gris claro a blanco: transparencia progresiva para que los bordes queden suaves
      if (light > 200) d[i + 3] = Math.round(d[i + 3] * Math.max(0, (235 - light) / 35))
    }
    ctx.putImageData(image, 0, 0)
  }
  return canvas
}
