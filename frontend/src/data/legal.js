/**
 * Textos de las páginas «Acerca de» y legales. Los usan la web (LegalPage), las páginas
 * generadas para Google y la versión en Markdown para agentes (scripts/prerender.mjs).
 * Son textos BÁSICOS de partida: antes de monetizar conviene que un profesional los revise.
 */

/** Correo público de contacto (también en los datos estructurados de la organización). */
export const CONTACT_EMAIL = 'contacto@multitoools.com'

export const LEGAL_UPDATED = 'diciembre de 2026'

export const LEGAL_PAGES = {
  'acerca-de': {
    title: 'Acerca de MultiTools Online',
    sections: [
      ['Qué es', 'MultiTools Online es una colección de herramientas gratuitas en línea para trabajar con PDF, hacer cálculos, ser más productivo y estudiar: unir, dividir y convertir PDF, calculadoras, generador de códigos QR, citas APA, promedio de notas y más.'],
      ['Cómo funciona', 'Casi todas las herramientas se ejecutan en tu navegador, así que tus archivos no salen de tu dispositivo. Las que necesitan más potencia (comprimir, proteger o traducir PDF y pasar documentos de Office a PDF) procesan el archivo en nuestro servidor y lo descartan al terminar.'],
      ['Gratis y sin registro', 'Todas las herramientas son gratuitas y no necesitas una cuenta para usarlas. La cuenta con Google es opcional y solo sirve para guardar resultados durante 5 días. Para cubrir sus costes, el sitio muestra anuncios de Google AdSense a quienes aceptan las cookies.'],
      ['Un proyecto independiente', 'MultiTools Online es un proyecto independiente en crecimiento: añadimos herramientas nuevas y mejoramos las existentes según lo que más necesitan quienes las usan.'],
      ['Contacto', `Para dudas, sugerencias, errores o temas de privacidad, escríbenos a ${CONTACT_EMAIL}. Respondemos en español.`],
    ],
  },
  privacidad: {
    title: 'Política de privacidad',
    sections: [
      ['Datos que tratamos', 'MultiTools Online no requiere registro. Las calculadoras y herramientas de productividad se ejecutan en tu navegador: los datos que escribes no se envían a nuestros servidores.'],
      ['Cuenta opcional con Google', 'Si decides iniciar sesión con Google, solo recibimos y guardamos tu nombre, tu correo y el identificador de tu cuenta de Google, para reconocerte. No obtenemos tu contraseña ni acceso a tu Gmail, Drive ni otros datos de Google. Puedes borrar tu cuenta en cualquier momento desde «Mis archivos» y se eliminará todo.'],
      ['Archivos guardados en tu cuenta', 'Solo guardamos en el servidor los archivos para los que pulsas «Guardar en mi cuenta». Se almacenan cifrados, solo tú puedes descargarlos y se borran automáticamente a los 5 días (o antes, si los borras tú). Hay un límite de espacio por cuenta.'],
      ['Archivos subidos', 'Los archivos que subas a las herramientas que usan el servidor se procesan únicamente para generar el resultado y se descartan al terminar. No los guardamos de forma permanente ni los compartimos con terceros.'],
      ['Medición de visitas (solo si aceptas)', 'Usamos Google Tag Manager para incorporar herramientas de medición de Google, como Google Analytics, que nos dicen cuántas personas visitan la web y qué herramientas se usan, para mejorarla. Solo se cargan si pulsas «Aceptar» en el aviso de cookies; si las rechazas, no se carga nada de Google y la web funciona igual. Google recibe datos técnicos como páginas vistas, tipo de dispositivo, navegador y una dirección IP aproximada, y los trata según su propia política de privacidad. Nunca enviamos a Google el contenido de tus archivos ni lo que escribes en las herramientas. Puedes cambiar tu elección cuando quieras en «Configurar cookies», al pie de cada página.'],
      ['Publicidad (solo si aceptas)', 'Si pulsas «Aceptar» en el aviso de cookies, mostramos anuncios de Google AdSense para mantener la web gratuita. Google y sus socios pueden usar cookies e identificadores para mostrar anuncios, incluidos anuncios personalizados según tus visitas a este y otros sitios, limitar cuántas veces ves uno y medir su rendimiento. Google trata esos datos según su propia política (policies.google.com/technologies/ads), y puedes desactivar los anuncios personalizados en adssettings.google.com. Si rechazas las cookies, no cargamos AdSense y no ves anuncios. Nunca compartimos con anunciantes el contenido de tus archivos ni lo que escribes en las herramientas.'],
      ['Contacto', `Si tienes dudas sobre el tratamiento de tus datos o quieres acceder a ellos, corregirlos o eliminarlos, escríbenos a ${CONTACT_EMAIL}.`],
    ],
  },
  terminos: {
    title: 'Términos de uso',
    sections: [
      ['Uso del servicio', 'Las herramientas se ofrecen de forma gratuita y "tal cual". Puedes usarlas para fines personales y profesionales siempre que respetes la ley.'],
      ['Responsabilidad', 'Los resultados de las calculadoras son orientativos. Verifica los cálculos importantes (financieros, fiscales, etc.) con un profesional.'],
      ['Contenido de los usuarios', 'Eres responsable de los archivos que subes y debes tener derecho a utilizarlos.'],
      ['Cuentas y archivos guardados', 'La cuenta es gratuita y opcional. El espacio para guardar archivos es temporal (5 días) y limitado; no es un servicio de copia de seguridad, así que conserva tus propias copias de lo importante.'],
      ['Cambios', 'Podemos actualizar estos términos. La versión vigente será siempre la publicada en esta página.'],
    ],
  },
  cookies: {
    title: 'Política de cookies',
    sections: [
      ['Resumen', 'MultiTools Online solo usa cookies técnicas necesarias y, si tú lo aceptas, cookies de medición y de publicidad de Google.'],
      ['Cookie de sesión', 'Si inicias sesión, usamos una única cookie técnica («mt_session») para mantener tu sesión abierta hasta 7 días. Es necesaria para que funcione tu cuenta, no sirve para seguirte y se borra al cerrar sesión.'],
      ['Inicio de sesión con Google', 'El botón «Iniciar sesión con Google» lo carga Google solo en las páginas donde lo usas, y Google puede utilizar sus propias cookies según su política de privacidad.'],
      ['Cookies de medición (opcionales)', 'Si pulsas «Aceptar» en el aviso de cookies, cargamos Google Tag Manager y las herramientas de medición de Google que configuremos en él (por ejemplo, Google Analytics, con cookies como «_ga»). Sirven para contar visitas y saber qué herramientas se usan. Si pulsas «Rechazar», no se cargan ni se crean esas cookies.'],
      ['Cookies de publicidad (opcionales)', 'Si pulsas «Aceptar», cargamos Google AdSense, que puede crear cookies como «__gads», «__gpi» o «__eoi» y usar identificadores para mostrarte anuncios (personalizados o no), evitar que veas el mismo anuncio muchas veces y medir su rendimiento. Más información en policies.google.com/technologies/ads. Si pulsas «Rechazar», no se carga AdSense y no ves anuncios.'],
      ['Tu elección', 'Guardamos tu elección en el almacenamiento de tu navegador («mto-consent-v2») para no preguntarte en cada visita. Puedes cambiarla cuando quieras en «Configurar cookies», al pie de cada página. Si retiras tu permiso, borramos las cookies de medición y publicidad de Google de este sitio y dejamos de cargar sus herramientas.'],
    ],
  },
}
