import { FileText, Calculator, Zap, GraduationCap } from 'lucide-react'

/**
 * Categorías de herramientas.
 * Las clases de color se escriben completas para que Tailwind las detecte.
 * Para añadir una categoría nueva basta con agregar un objeto aquí.
 */
export const categories = [
  {
    id: 'pdf',
    name: 'PDF',
    description: 'Convierte, une, divide y protege tus documentos PDF.',
    icon: FileText,
    color: {
      text: 'text-rose-600',
      bg: 'bg-rose-50',
      ring: 'ring-rose-200',
      solid: 'bg-rose-600',
    },
  },
  {
    id: 'calculadoras',
    name: 'Calculadoras',
    description: 'Calcula edades, préstamos, impuestos, porcentajes y más.',
    icon: Calculator,
    color: {
      text: 'text-sky-600',
      bg: 'bg-sky-50',
      ring: 'ring-sky-200',
      solid: 'bg-sky-600',
    },
  },
  {
    id: 'productividad',
    name: 'Productividad',
    description: 'Códigos QR, contraseñas, contador de palabras y utilidades.',
    icon: Zap,
    color: {
      text: 'text-emerald-600',
      bg: 'bg-emerald-50',
      ring: 'ring-emerald-200',
      solid: 'bg-emerald-600',
    },
  },
  {
    id: 'educacion',
    name: 'Educación',
    description: 'Citas en formato APA, promedio de notas y ayudas para estudiar.',
    icon: GraduationCap,
    color: {
      text: 'text-violet-600',
      bg: 'bg-violet-50',
      ring: 'ring-violet-200',
      solid: 'bg-violet-600',
    },
  },
]

export const getCategoryById = (id) => categories.find((c) => c.id === id)
