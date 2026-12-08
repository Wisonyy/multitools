/** Tarjeta para mostrar un resultado: número grande + etiqueta. */
export default function StatCard({ value, label, highlight = false }) {
  return (
    <div className={`rounded-xl p-4 text-center ${highlight ? 'bg-brand-600 text-white' : 'bg-slate-50 text-slate-900 ring-1 ring-slate-200'}`}>
      <p className="text-3xl font-extrabold tabular-nums">{value}</p>
      <p className={`mt-1 text-sm ${highlight ? 'text-brand-100' : 'text-slate-500'}`}>{label}</p>
    </div>
  )
}
