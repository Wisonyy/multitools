/** Casilla de verificación con texto. */
export default function Checkbox({ checked, onChange, children, className = '' }) {
  return (
    <label className={`flex cursor-pointer items-center gap-3 text-sm text-slate-700 ${className}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 rounded accent-brand-600" />
      {children}
    </label>
  )
}
