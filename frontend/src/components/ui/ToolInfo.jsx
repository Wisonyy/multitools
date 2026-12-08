/**
 * Sección de texto explicativo bajo cada herramienta.
 * Ayuda al usuario y al SEO (Google valora contenido útil).
 * sections: [{ title, content }] — content puede ser texto o JSX.
 */
export default function ToolInfo({ sections }) {
  return (
    <div className="mt-10 space-y-6 border-t border-slate-100 pt-8">
      {sections.map(({ title, content }) => (
        <section key={title}>
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <div className="mt-2 space-y-2 leading-relaxed text-slate-600">{content}</div>
        </section>
      ))}
    </div>
  )
}
