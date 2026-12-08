import { useState } from 'react'

/**
 * Permite reordenar una lista arrastrando con el ratón.
 * En móviles se siguen usando los botones de flecha (arrastrar no funciona igual en pantallas táctiles).
 * Uso: const { itemProps, dragging, over } = useDragReorder((from, to) => ...)
 *      <li {...itemProps(index)}>
 */
export default function useDragReorder(onMove) {
  const [dragging, setDragging] = useState(null)
  const [over, setOver] = useState(null)

  const end = () => {
    setDragging(null)
    setOver(null)
  }

  const itemProps = (index) => ({
    draggable: true,
    onDragStart: (e) => {
      setDragging(index)
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', String(index))
    },
    onDragOver: (e) => {
      if (dragging === null) return // no es un elemento de esta lista (p. ej. un archivo)
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
      if (over !== index) setOver(index)
    },
    onDrop: (e) => {
      if (dragging === null) return
      e.preventDefault()
      if (dragging !== index) onMove(dragging, index)
      end()
    },
    onDragEnd: end,
  })

  return { itemProps, dragging, over }
}
