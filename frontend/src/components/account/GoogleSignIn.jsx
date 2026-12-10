import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.jsx'
import { loginWithGoogle } from '../../services/account.js'
import ErrorNote from '../files/ErrorNote.jsx'
import Spinner from '../Spinner.jsx'

const GIS_SRC = 'https://accounts.google.com/gsi/client'
let gisPromise = null

/** Carga el script oficial de Google solo cuando hace falta (no en todas las páginas). */
function loadGis() {
  if (window.google?.accounts?.id) return Promise.resolve()
  gisPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = GIS_SRC
    s.async = true
    s.onload = resolve
    s.onerror = () => {
      gisPromise = null
      reject(new Error('gis'))
    }
    document.head.appendChild(s)
  })
  return gisPromise
}

/** Botón oficial «Iniciar sesión con Google». onDone se llama tras iniciar sesión. */
export default function GoogleSignIn({ onDone }) {
  const { googleClientId, setUser } = useAuth()
  const box = useRef(null)
  const done = useRef(onDone)
  done.current = onDone
  const [status, setStatus] = useState('loading') // loading | ready | busy | error
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    loadGis()
      .then(() => {
        if (cancelled || !box.current) return
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          ux_mode: 'popup',
          callback: async ({ credential }) => {
            setStatus('busy')
            setError('')
            try {
              const { user } = await loginWithGoogle(credential)
              setUser(user)
              done.current?.(user)
            } catch (err) {
              setError(err.message)
              setStatus('ready')
            }
          },
        })
        window.google.accounts.id.renderButton(box.current, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', locale: 'es' })
        setStatus('ready')
      })
      .catch(() => {
        if (!cancelled) {
          setStatus('error')
          setError('No se pudo cargar el inicio de sesión de Google. Revisa tu conexión o si un bloqueador lo impide.')
        }
      })
    return () => {
      cancelled = true
    }
  }, [googleClientId, setUser])

  return (
    <div className="flex flex-col items-center gap-3">
      {status === 'loading' && <Spinner label="Cargando…" />}
      {status === 'busy' && <Spinner label="Iniciando sesión…" />}
      <div ref={box} className={status === 'ready' ? '' : 'hidden'} />
      <ErrorNote>{error}</ErrorNote>
    </div>
  )
}
