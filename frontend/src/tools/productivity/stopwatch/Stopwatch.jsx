import { useCallback, useEffect, useState } from 'react'
import { Download, Flag, Pause, Play, RotateCcw } from 'lucide-react'
import CopyButton from '../../../components/ui/CopyButton.jsx'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import { downloadTextFile, toCsv } from '../../../utils/download.js'
import { elapsed, formatTime, formatTimeText, initialState, lap, lapDetails, pause, reset, start } from './stopwatchUtils.js'

export default function Stopwatch() {
  const [state, setState] = useState(initialState)
  const [now, setNow] = useState(() => Date.now())
  const running = state.status === 'running'

  // Mientras corre, refrescamos la pantalla en cada fotograma (~60 veces/s)
  useEffect(() => {
    if (!running) return
    let frame
    const tick = () => {
      setNow(Date.now())
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [running])

  const toggle = useCallback(() => setState((s) => (s.status === 'running' ? pause(s, Date.now()) : start(s, Date.now()))), [])
  const addLap = useCallback(() => setState((s) => lap(s, Date.now())), [])
  const doReset = useCallback(() => setState(reset()), [])

  // Atajos de teclado: Espacio = iniciar/pausar, V = vuelta, R = reiniciar
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      const tag = e.target.tagName
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || e.target.isContentEditable) return
      if (e.code === 'Space' && tag !== 'BUTTON') {
        e.preventDefault()
        toggle()
      } else if (e.key === 'v' || e.key === 'V') addLap()
      else if (e.key === 'r' || e.key === 'R') doReset()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggle, addLap, doReset])

  const current = elapsed(state, running ? now : 0)
  const { main, fraction } = formatTime(current)
  const laps = lapDetails(state.laps)
  const currentLapTime = current - (state.laps.at(-1) ?? 0)

  const lapsText = laps.map((l) => `Vuelta ${l.number}\t${formatTimeText(l.time)}\t${formatTimeText(l.total)}`).join('\n')
  const downloadCsv = () =>
    downloadTextFile(
      'vueltas-cronometro.csv',
      toCsv(['Vuelta', 'Tiempo de vuelta', 'Tiempo total'], laps.map((l) => [l.number, formatTimeText(l.time), formatTimeText(l.total)])),
      'text/csv',
    )

  const buttonBase = 'inline-flex min-w-28 items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold transition disabled:opacity-40'

  return (
    <div>
      {/* Pantalla */}
      <div className="rounded-2xl bg-ink px-4 py-10 text-center text-white" role="timer" aria-live="off">
        <p className="font-mono text-6xl font-bold tracking-tight tabular-nums sm:text-8xl">
          {main}
          <span className="text-3xl text-slate-400 sm:text-5xl">,{fraction}</span>
        </p>
        {state.laps.length > 0 && (
          <p className="mt-3 font-mono text-sm text-slate-400 tabular-nums">
            Vuelta {state.laps.length + 1}: {formatTimeText(currentLapTime)}
          </p>
        )}
        <p className="sr-only" aria-live="polite">
          {state.status === 'running' ? 'Cronómetro en marcha' : state.status === 'paused' ? `En pausa en ${formatTimeText(current)}` : 'Cronómetro a cero'}
        </p>
      </div>

      {/* Controles */}
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={toggle}
          className={`${buttonBase} ${running ? 'bg-amber-500 text-white hover:bg-amber-600' : 'bg-brand-600 text-white hover:bg-brand-700'}`}
        >
          {running ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
          {running ? 'Pausar' : state.status === 'paused' ? 'Reanudar' : 'Iniciar'}
        </button>
        <button type="button" onClick={addLap} disabled={!running} className={`${buttonBase} bg-slate-100 text-slate-800 hover:bg-slate-200`}>
          <Flag className="h-5 w-5" aria-hidden="true" /> Vuelta
        </button>
        <button type="button" onClick={doReset} disabled={state.status === 'idle'} className={`${buttonBase} bg-slate-100 text-slate-800 hover:bg-slate-200`}>
          <RotateCcw className="h-5 w-5" aria-hidden="true" /> Reiniciar
        </button>
      </div>
      <p className="mt-3 hidden text-center text-xs text-slate-400 sm:block">
        Atajos: <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">Espacio</kbd> iniciar/pausar ·{' '}
        <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">V</kbd> vuelta ·{' '}
        <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">R</kbd> reiniciar
      </p>

      {/* Vueltas */}
      {laps.length > 0 && (
        <div className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900">Vueltas ({laps.length})</h2>
            <div className="flex gap-2">
              <CopyButton text={lapsText} label="Copiar" />
              <button
                type="button"
                onClick={downloadCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" /> CSV
              </button>
            </div>
          </div>
          <div className="mt-3 max-h-80 overflow-auto rounded-xl ring-1 ring-slate-200">
            <table className="w-full text-sm tabular-nums">
              <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-left font-medium">Vuelta</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Tiempo</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white font-mono">
                {[...laps].reverse().map((l) => (
                  <tr key={l.number} className={l.best ? 'text-emerald-700' : l.worst ? 'text-rose-600' : 'text-slate-800'}>
                    <th scope="row" className="px-4 py-2 text-left font-sans font-medium">
                      {l.number}
                      {l.best && <span className="ml-2 text-xs font-normal">más rápida</span>}
                      {l.worst && <span className="ml-2 text-xs font-normal">más lenta</span>}
                    </th>
                    <td className="px-4 py-2 text-right">{formatTimeText(l.time)}</td>
                    <td className="px-4 py-2 text-right text-slate-500">{formatTimeText(l.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ToolInfo
        sections={[
          {
            title: '¿Cómo funciona?',
            content: (
              <p>
                Pulsa «Iniciar» para empezar a contar y «Vuelta» para guardar un parcial sin detener el cronómetro. La vuelta
                más rápida aparece en verde y la más lenta en rojo. Puedes copiar o descargar las vueltas en CSV para abrirlas
                en Excel.
              </p>
            ),
          },
          {
            title: '¿Es preciso?',
            content: (
              <p>
                Sí. En lugar de sumar segundos, el cronómetro calcula el tiempo con el reloj del sistema, por
                lo que no se desajusta aunque cambies de pestaña o bloquees la pantalla. Ten en cuenta que si cierras o
                recargas la página, el tiempo se pierde.
              </p>
            ),
          },
        ]}
      />
    </div>
  )
}
