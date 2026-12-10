import {
  FileOutput, Combine, Scissors, FilePen, FileArchive, FileLock2, LockOpen, Stamp, ListOrdered, PenLine, FileType, FileText, FileSpreadsheet, Presentation,
  Cake, Coins, Ruler, Percent, Receipt, Landmark,
  QrCode, Type, KeyRound, Timer, CaseSensitive, Fingerprint,
} from 'lucide-react'

/**
 * Registro central de herramientas.
 *
 * Cada herramienta tiene:
 *  - slug: parte de la URL (ej. /calculadora-de-edad). Debe ser única.
 *  - name / description: textos visibles y base para el SEO.
 *  - category: id de una categoría de data/categories.js.
 *  - icon: componente de lucide-react.
 *  - keywords: palabras extra para el buscador.
 *  - popular: si aparece en "Herramientas populares".
 *  - component: import dinámico de la herramienta. Si es null,
 *    la página muestra "En desarrollo" (nunca un botón falso).
 *
 * Para añadir una herramienta: crea su componente en src/tools/<categoría>/
 * y agrega un objeto aquí. No hay que tocar nada más.
 */
export const tools = [
  // ---------- PDF ----------
  {
    slug: 'convertir-pdf',
    name: 'Convertir PDF',
    description: 'Convierte PDF a JPG o PNG, y fotos o imágenes a PDF.',
    category: 'pdf',
    icon: FileOutput,
    keywords: ['jpg', 'png', 'imagen', 'foto', 'transformar', 'pasar'],
    popular: true,
    component: () => import('../tools/pdf/convert-pdf/ConvertPdf.jsx'),
  },
  {
    slug: 'unir-pdf',
    name: 'Unir PDF',
    description: 'Combina varios archivos PDF en un solo documento.',
    category: 'pdf',
    icon: Combine,
    keywords: ['combinar', 'juntar', 'fusionar', 'merge'],
    popular: true,
    component: () => import('../tools/pdf/merge-pdf/MergePdf.jsx'),
  },
  {
    slug: 'dividir-pdf',
    name: 'Dividir PDF',
    description: 'Separa un PDF en varios archivos o extrae páginas.',
    category: 'pdf',
    icon: Scissors,
    keywords: ['separar', 'extraer', 'paginas', 'split', 'cortar'],
    component: () => import('../tools/pdf/split-pdf/SplitPdf.jsx'),
  },
  {
    slug: 'editar-pdf',
    name: 'Editar PDF',
    description: 'Rota, reordena y elimina páginas de tu PDF.',
    category: 'pdf',
    icon: FilePen,
    keywords: ['rotar', 'girar', 'ordenar', 'eliminar', 'borrar', 'paginas'],
    component: () => import('../tools/pdf/edit-pdf/EditPdf.jsx'),
  },
  {
    slug: 'comprimir-pdf',
    name: 'Comprimir PDF',
    description: 'Reduce el tamaño de tus PDF manteniendo la calidad.',
    category: 'pdf',
    icon: FileArchive,
    keywords: ['reducir', 'tamaño', 'peso', 'optimizar', 'achicar'],
    popular: true,
    component: () => import('../tools/pdf/compress-pdf/CompressPdf.jsx'),
  },
  {
    slug: 'proteger-pdf',
    name: 'Proteger PDF',
    description: 'Añade una contraseña para cifrar tu documento PDF.',
    category: 'pdf',
    icon: FileLock2,
    keywords: ['contraseña', 'cifrar', 'seguridad', 'bloquear', 'clave', 'encriptar'],
    component: () => import('../tools/pdf/protect-pdf/ProtectPdf.jsx'),
  },
  {
    slug: 'desbloquear-pdf',
    name: 'Desbloquear PDF',
    description: 'Quita la contraseña o las restricciones de un PDF del que conoces la clave.',
    category: 'pdf',
    icon: LockOpen,
    keywords: ['quitar contraseña', 'desproteger', 'descifrar', 'restricciones', 'clave', 'abrir'],
    component: () => import('../tools/pdf/unlock-pdf/UnlockPdf.jsx'),
  },
  {
    slug: 'firmar-pdf',
    name: 'Firmar PDF',
    description: 'Dibuja, escribe o sube tu firma y colócala en el documento.',
    category: 'pdf',
    icon: PenLine,
    keywords: ['firma', 'firmar', 'rubrica', 'contrato', 'autografa'],
    popular: true,
    component: () => import('../tools/pdf/sign-pdf/SignPdf.jsx'),
  },
  {
    slug: 'marca-de-agua-pdf',
    name: 'Marca de agua en PDF',
    description: 'Añade un texto como «Confidencial» o «Borrador» sobre las páginas.',
    category: 'pdf',
    icon: Stamp,
    keywords: ['marca de agua', 'sello', 'confidencial', 'borrador', 'copia', 'watermark'],
    component: () => import('../tools/pdf/watermark-pdf/WatermarkPdf.jsx'),
  },
  {
    slug: 'numerar-paginas-pdf',
    name: 'Numerar páginas PDF',
    description: 'Añade números de página en la posición y el formato que quieras.',
    category: 'pdf',
    icon: ListOrdered,
    keywords: ['numeros de pagina', 'paginar', 'numeracion', 'foliar', 'pie de pagina'],
    component: () => import('../tools/pdf/number-pages/NumberPages.jsx'),
  },
  {
    slug: 'pdf-a-texto',
    name: 'PDF a texto',
    description: 'Extrae el texto de un PDF para copiarlo o guardarlo como .txt.',
    category: 'pdf',
    icon: FileType,
    keywords: ['extraer texto', 'txt', 'copiar texto', 'convertir', 'leer'],
    component: () => import('../tools/pdf/pdf-to-text/PdfToText.jsx'),
  },
  {
    slug: 'word-a-pdf',
    name: 'Word a PDF',
    description: 'Convierte documentos de Word (DOCX, DOC) a PDF manteniendo el formato.',
    category: 'pdf',
    icon: FileText,
    keywords: ['word', 'docx', 'doc', 'documento', 'convertir', 'odt', 'rtf'],
    popular: true,
    component: () => import('../tools/pdf/office-to-pdf/WordToPdf.jsx'),
  },
  {
    slug: 'excel-a-pdf',
    name: 'Excel a PDF',
    description: 'Convierte hojas de cálculo de Excel (XLSX, XLS) a PDF.',
    category: 'pdf',
    icon: FileSpreadsheet,
    keywords: ['excel', 'xlsx', 'xls', 'hoja de calculo', 'tabla', 'convertir', 'ods'],
    component: () => import('../tools/pdf/office-to-pdf/ExcelToPdf.jsx'),
  },
  {
    slug: 'powerpoint-a-pdf',
    name: 'PowerPoint a PDF',
    description: 'Convierte presentaciones de PowerPoint (PPTX, PPT) a PDF.',
    category: 'pdf',
    icon: Presentation,
    keywords: ['powerpoint', 'pptx', 'ppt', 'presentacion', 'diapositivas', 'convertir', 'odp'],
    component: () => import('../tools/pdf/office-to-pdf/PowerPointToPdf.jsx'),
  },

  // ---------- CALCULADORAS ----------
  {
    slug: 'calculadora-de-edad',
    name: 'Calculadora de edad',
    description: 'Calcula tu edad exacta en años, meses y días.',
    category: 'calculadoras',
    icon: Cake,
    keywords: ['cumpleaños', 'nacimiento', 'fecha', 'años'],
    popular: true,
    component: () => import('../tools/calculators/age-calculator/AgeCalculator.jsx'),
  },
  {
    slug: 'conversor-de-monedas',
    name: 'Conversor de monedas',
    description: 'Convierte entre 30 divisas con los tipos de referencia diarios del BCE.',
    category: 'calculadoras',
    icon: Coins,
    keywords: ['divisas', 'dolar', 'euro', 'cambio', 'dinero'],
    popular: true,
    component: () => import('../tools/calculators/currency-converter/CurrencyConverter.jsx'),
  },
  {
    slug: 'conversor-de-unidades',
    name: 'Conversor de unidades',
    description: 'Convierte longitud, peso, temperatura, volumen y más.',
    category: 'calculadoras',
    icon: Ruler,
    keywords: ['metros', 'kilos', 'celsius', 'medidas', 'longitud'],
    component: () => import('../tools/calculators/unit-converter/UnitConverter.jsx'),
  },
  {
    slug: 'calculadora-de-porcentajes',
    name: 'Calculadora de porcentajes',
    description: 'Calcula porcentajes, aumentos y descuentos al instante.',
    category: 'calculadoras',
    icon: Percent,
    keywords: ['porciento', 'descuento', 'aumento', 'tanto por ciento'],
    popular: true,
    component: () => import('../tools/calculators/percentage-calculator/PercentageCalculator.jsx'),
  },
  {
    slug: 'calculadora-de-impuestos',
    name: 'Calculadora de impuestos',
    description: 'Calcula el IVA u otros impuestos sobre un importe.',
    category: 'calculadoras',
    icon: Receipt,
    keywords: ['iva', 'tasa', 'precio', 'neto', 'bruto'],
    component: () => import('../tools/calculators/tax-calculator/TaxCalculator.jsx'),
  },
  {
    slug: 'calculadora-de-prestamos',
    name: 'Calculadora de préstamos',
    description: 'Calcula la cuota mensual y los intereses de un préstamo.',
    category: 'calculadoras',
    icon: Landmark,
    keywords: ['hipoteca', 'credito', 'cuota', 'interes', 'amortizacion'],
    component: () => import('../tools/calculators/loan-calculator/LoanCalculator.jsx'),
  },

  // ---------- PRODUCTIVIDAD ----------
  {
    slug: 'generador-de-codigos-qr',
    name: 'Generador de códigos QR',
    description: 'Crea códigos QR de enlaces, Wi-Fi, correo o teléfono y descárgalos en PNG o SVG.',
    category: 'productividad',
    icon: QrCode,
    keywords: ['qr', 'codigo', 'enlace', 'url', 'wifi', 'png', 'svg'],
    popular: true,
    component: () => import('../tools/productivity/qr-generator/QrGenerator.jsx'),
  },
  {
    slug: 'contador-de-palabras',
    name: 'Contador de palabras',
    description: 'Cuenta palabras, caracteres, frases y párrafos de un texto.',
    category: 'productividad',
    icon: Type,
    keywords: ['caracteres', 'letras', 'texto', 'contar'],
    component: () => import('../tools/productivity/word-counter/WordCounter.jsx'),
  },
  {
    slug: 'generador-de-contrasenas',
    name: 'Generador de contraseñas',
    description: 'Genera contraseñas seguras al azar o a partir de tus propias palabras.',
    category: 'productividad',
    icon: KeyRound,
    keywords: ['password', 'clave', 'segura', 'aleatoria', 'personalizada', 'palabras', 'memorable', 'nombre'],
    popular: true,
    component: () => import('../tools/productivity/password-generator/PasswordGenerator.jsx'),
  },
  {
    slug: 'cronometro',
    name: 'Cronómetro',
    description: 'Cronómetro en línea con vueltas, preciso y fácil de usar.',
    category: 'productividad',
    icon: Timer,
    keywords: ['tiempo', 'temporizador', 'vueltas', 'reloj'],
    component: () => import('../tools/productivity/stopwatch/Stopwatch.jsx'),
  },
  {
    slug: 'conversor-de-texto',
    name: 'Conversor de texto',
    description: 'Cambia a mayúsculas, minúsculas, tipo título y más.',
    category: 'productividad',
    icon: CaseSensitive,
    keywords: ['mayusculas', 'minusculas', 'formato', 'capitalizar'],
    component: () => import('../tools/productivity/text-converter/TextConverter.jsx'),
  },
  {
    slug: 'generador-de-uuid',
    name: 'Generador de UUID',
    description: 'Genera UUID v4 y v7 al instante, en lote, y valida cualquier UUID.',
    category: 'productividad',
    icon: Fingerprint,
    keywords: ['guid', 'identificador', 'id', 'unico', 'v4', 'v7', 'validar'],
    component: () => import('../tools/productivity/uuid-generator/UuidGenerator.jsx'),
  },
]

export const getToolBySlug = (slug) => tools.find((t) => t.slug === slug)
export const getToolsByCategory = (categoryId) => tools.filter((t) => t.category === categoryId)
export const popularTools = tools.filter((t) => t.popular)
