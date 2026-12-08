import Seo from '../components/Seo.jsx'

/*
 * Textos legales BÁSICOS de partida. Antes de monetizar o recibir mucho
 * tráfico conviene que un profesional los revise según tu país.
 */
const pages = {
  privacidad: {
    title: 'Política de privacidad',
    sections: [
      ['Datos que tratamos', 'MultiTools Online no requiere registro. Las calculadoras y herramientas de productividad se ejecutan en tu navegador: los datos que escribes no se envían a nuestros servidores.'],
      ['Archivos subidos', 'Los archivos que subas a las herramientas PDF se procesan únicamente para generar el resultado y se eliminan automáticamente después. No los guardamos de forma permanente ni los compartimos con terceros.'],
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
      ['Cambios', 'Podemos actualizar estos términos. La versión vigente será siempre la publicada en esta página.'],
    ],
  },
  cookies: {
    title: 'Política de cookies',
    sections: [
      ['Situación actual', 'Actualmente MultiTools Online no utiliza cookies de publicidad ni de seguimiento.'],
      ['En el futuro', 'Si activamos publicidad o analítica, te informaremos aquí y te pediremos consentimiento cuando la ley lo exija.'],
    ],
  },
}

export default function LegalPage({ page }) {
  const content = pages[page]
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Seo title={content.title} description={content.sections[0][1]} path={`/${page}`} />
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
