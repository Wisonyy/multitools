import Seo from '../components/Seo.jsx'
import { LEGAL } from '../data/seo.js'

/*
 * Textos legales BÁSICOS de partida. Antes de monetizar o recibir mucho
 * tráfico conviene que un profesional los revise según tu país.
 */
const pages = {
  privacidad: {
    title: 'Política de privacidad',
    sections: [
      ['Datos que tratamos', 'MultiTools Online no requiere registro. Las calculadoras y herramientas de productividad se ejecutan en tu navegador: los datos que escribes no se envían a nuestros servidores.'],
      ['Cuenta opcional con Google', 'Si decides iniciar sesión con Google, solo recibimos y guardamos tu nombre, tu correo y el identificador de tu cuenta de Google, para reconocerte. No obtenemos tu contraseña ni acceso a tu Gmail, Drive ni otros datos de Google. Puedes borrar tu cuenta en cualquier momento desde «Mis archivos» y se eliminará todo.'],
      ['Archivos guardados en tu cuenta', 'Solo guardamos en el servidor los archivos para los que pulsas «Guardar en mi cuenta». Se almacenan cifrados, solo tú puedes descargarlos y se borran automáticamente a los 5 días (o antes, si los borras tú). Hay un límite de espacio por cuenta.'],
      ['Archivos subidos', 'Los archivos que subas a las herramientas que usan el servidor se procesan únicamente para generar el resultado y se descartan al terminar. No los guardamos de forma permanente ni los compartimos con terceros.'],
      ['Medición de visitas (solo si aceptas)', 'Usamos Google Tag Manager para incorporar herramientas de medición de Google, como Google Analytics, que nos dicen cuántas personas visitan la web y qué herramientas se usan, para mejorarla. Solo se cargan si pulsas «Aceptar» en el aviso de cookies; si las rechazas, no se carga nada de Google y la web funciona igual. Google recibe datos técnicos como páginas vistas, tipo de dispositivo, navegador y una dirección IP aproximada, y los trata según su propia política de privacidad. Nunca enviamos a Google el contenido de tus archivos ni lo que escribes en las herramientas. Puedes cambiar tu elección cuando quieras en «Configurar cookies», al pie de cada página.'],
      ['Publicidad', 'En el futuro el sitio podrá mostrar anuncios de Google AdSense. Google puede usar cookies para mostrar anuncios. Esta política se actualizará antes de activarlos.'],
      ['Contacto', 'Si tienes dudas sobre el tratamiento de tus datos, puedes escribirnos a través de los canales de contacto del sitio.'],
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
      ['Resumen', 'MultiTools Online solo usa cookies técnicas necesarias y, si tú lo aceptas, cookies de medición de Google. Actualmente no usamos cookies de publicidad.'],
      ['Cookie de sesión', 'Si inicias sesión, usamos una única cookie técnica («mt_session») para mantener tu sesión abierta hasta 7 días. Es necesaria para que funcione tu cuenta, no sirve para seguirte y se borra al cerrar sesión.'],
      ['Inicio de sesión con Google', 'El botón «Iniciar sesión con Google» lo carga Google solo en las páginas donde lo usas, y Google puede utilizar sus propias cookies según su política de privacidad.'],
      ['Cookies de medición (opcionales)', 'Si pulsas «Aceptar» en el aviso de cookies, cargamos Google Tag Manager y las herramientas de medición de Google que configuremos en él (por ejemplo, Google Analytics, con cookies como «_ga»). Sirven para contar visitas y saber qué herramientas se usan. Si pulsas «Rechazar», no se cargan ni se crean esas cookies.'],
      ['Tu elección', 'Guardamos tu elección en el almacenamiento de tu navegador («mto-consent-v1») para no preguntarte en cada visita. Puedes cambiarla cuando quieras en «Configurar cookies», al pie de cada página. Si retiras tu permiso, borramos las cookies de medición de Google de este sitio.'],
      ['En el futuro', 'Si activamos publicidad, te informaremos aquí y te pediremos consentimiento cuando la ley lo exija.'],
    ],
  },
}

export default function LegalPage({ page }) {
  const content = pages[page]
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Seo title={content.title} description={LEGAL[page].description} path={`/${page}`} />
      <h1 className="text-3xl font-bold text-slate-900">{content.title}</h1>
      <p className="mt-2 text-sm text-slate-400">Última actualización: diciembre de 2026</p>
      <div className="mt-8 space-y-6">
        {content.sections.map(([heading, text]) => (
          <section key={heading}>
            <h2 className="text-lg font-semibold text-slate-900">{heading}</h2>
            <p className="mt-1 leading-relaxed text-slate-600">{text}</p>
          </section>
        ))}
      </div>
    </article>
  )
}
