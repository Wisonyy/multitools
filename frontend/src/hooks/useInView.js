import { useEffect, useState } from 'react'

/**
 * Devuelve true en cuanto el elemento aparece (o está a punto de aparecer) en pantalla.
 * Sirve para dibujar miniaturas solo cuando hacen falta.
 */
export default function useInView(ref, rootMargin = '200px') {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || inView) return
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      { rootMargin },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, rootMargin, inView])
  return inView
}
