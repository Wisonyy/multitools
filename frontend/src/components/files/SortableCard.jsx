import { ArrowLeft, ArrowRight, Eye, GripVertical, Trash2 } from 'lucide-react'
import { OrderBadge } from './ResultPanel.jsx'

/**
 * Tarjeta de un archivo en una lista ordenable: número de orden, miniatura,
 * datos y botones para verlo, moverlo o quitarlo. Se puede arrastrar con el ratón.
 */
export default function SortableCard({
  position,
  total,
  name,
  thumb,
  children,
  error,
  onPreview,
  onMove,
  onRemove,
  dragProps,
  isDragging,
  isOver,
}) {
  return (
    <li
      {...dragProps}
      className={`group flex cursor-grab flex-col rounded-xl bg-white p-2 ring-1 transition active:cursor-grabbing ${
        error ? 'ring-rose-200' : isOver ? 'ring-2 ring-brand-500' : 'ring-slate-200 hover:ring-slate-300'
      } ${isDragging ? 'opacity-40' : ''}`}
    >
      <div className="relative">
        <OrderBadge n={position + 1} />
        <GripVertical className="absolute top-2 right-1.5 z-10 h-4 w-4 text-slate-400 opacity-0 transition group-hover:opacity-100" aria-hidden="true" />
        <button type="button" onClick={onPreview} className="block w-full rounded-lg" aria-label={`Ver ${name} en grande`} disabled={Boolean(error)}>
          {thumb}
        </button>
      </div>
      <p className="mt-2 truncate text-xs font-medium text-slate-800" title={name}>{name}</p>
      <div className={`text-xs ${error ? 'text-rose-600' : 'text-slate-500'}`}>{error || children}</div>
      <div className="mt-auto flex items-center justify-between pt-1.5">
        <button type="button" onClick={() => onMove(-1)} disabled={position === 0} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label={`Mover ${name} antes`}>
          <ArrowLeft className="h-4 w-4" />
        </button>
        {!error && (
          <button type="button" onClick={onPreview} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label={`Ver ${name}`}>
            <Eye className="h-4 w-4" />
          </button>
        )}
        <button type="button" onClick={onRemove} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600" aria-label={`Quitar ${name}`}>
          <Trash2 className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => onMove(1)} disabled={position === total - 1} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30" aria-label={`Mover ${name} después`}>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </li>
  )
}
