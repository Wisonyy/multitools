import { useState } from 'react'
import { Shuffle, Type } from 'lucide-react'
import ToolInfo from '../../../components/ui/ToolInfo.jsx'
import RandomPasswordPanel from './RandomPasswordPanel.jsx'
import CustomPasswordPanel from './CustomPasswordPanel.jsx'

const modes = [
  { id: 'random', label: 'Aleatoria', hint: 'La más segura', icon: Shuffle, Panel: RandomPasswordPanel },
  { id: 'custom', label: 'Con tus palabras', hint: 'Más fácil de recordar', icon: Type, Panel: CustomPasswordPanel },
]

export default function PasswordGenerator() {
  const [modeId, setModeId] = useState('random')
  const { Panel } = modes.find((m) => m.id === modeId)

  return (
    <div>
      <div role="tablist" aria-label="Tipo de contraseña" className="mb-6 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5">
        {modes.map(({ id, label, hint, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={modeId === id}
            onClick={() => setModeId(id)}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 transition ${
              modeId === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Icon className="hidden h-5 w-5 shrink-0 sm:block" aria-hidden="true" />
            <span className="text-left">
              <span className="block text-sm font-semibold">{label}</span>
              <span className="block text-xs text-slate-500">{hint}</span>
            </span>
          </button>
        ))}
      </div>

      {/* key: al cambiar de modo se monta el panel desde cero */}
      <Panel key={modeId} />

      <ToolInfo
        sections={[
          {
            title: '¿Es seguro generar contraseñas aquí?',
            content: (
              <p>
                Sí. Las contraseñas se generan <strong>en tu navegador</strong> con el generador criptográfico del sistema
                (<code>crypto.getRandomValues</code>). Ni las contraseñas ni las palabras que escribas se envían a ningún
                servidor ni se guardan: al cerrar la página desaparecen.
              </p>
            ),
          },
          {
            title: '¿Aleatoria o con mis palabras?',
            content: (
              <>
                <p>
                  <strong>Aleatoria</strong> es la opción más segura: ideal si usas un gestor de contraseñas que las recuerde
                  por ti.
                </p>
                <p>
                  <strong>Con tus palabras</strong> crea contraseñas más fáciles de recordar: mezcla tus palabras con
                  mayúsculas, sustituciones, números y símbolos al azar. Su seguridad depende solo de esa parte aleatoria,
                  por eso conviene subir el número de números y símbolos.
                </p>
              </>
            ),
          },
          {
            title: '¿Qué hace fuerte a una contraseña?',
            content: (
              <ul className="list-disc space-y-1 pl-5">
                <li>La <strong>longitud</strong> es lo que más cuenta: 16 caracteres o más.</li>
                <li>Mezclar mayúsculas, minúsculas, números y símbolos.</li>
                <li>No usar datos personales: nombres, fechas de nacimiento o mascotas.</li>
                <li>Usar una contraseña distinta para cada servicio.</li>
              </ul>
            ),
          },
          {
            title: '¿Qué son los bits de entropía?',
            content: (
              <p>
                Miden cuántos intentos haría falta para adivinarla por fuerza bruta: cada bit duplica la dificultad. Por
                encima de 80 bits se considera muy segura para la mayoría de usos.
              </p>
            ),
          },
        ]}
      />
    </div>
  )
}
