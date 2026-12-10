import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Clock, Download, FileText, LogOut, ShieldCheck, Trash2, UserX } from 'lucide-react'
import Seo from '../components/Seo.jsx'
import Spinner from '../components/Spinner.jsx'
import ErrorNote from '../components/files/ErrorNote.jsx'
import GoogleSignIn from '../components/account/GoogleSignIn.jsx'
import { useAuth } from '../hooks/useAuth.jsx'
import { deleteAccount, deleteFile, fileUrl, listFiles, timeLeft } from '../services/account.js'
import { getToolBySlug } from '../data/tools.js'
import { formatBytes } from '../utils/files.js'

export default function AccountPage() {
  const { loading, enabled, user, logout } = useAuth()

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Seo title={user ? 'Mis archivos' : 'Iniciar sesión'} description="Guarda los resultados de las herramientas durante 5 días en tu cuenta." path="/cuenta" noindex />
      {loading ? (
        <Spinner />
      ) : !enabled ? (
        <div className="py-10 text-center">
          <h1 className="text-2xl font-bold text-slate-900">Cuentas no disponibles</h1>
          <p className="mt-2 text-slate-600">Ahora mismo no es posible iniciar sesión. Todas las herramientas siguen funcionando sin cuenta.</p>
          <Link to="/" className="mt-5 inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">Ir al inicio</Link>
        </div>
      ) : user ? (
        <MyFiles user={user} onLogout={logout} />
      ) : (
        <SignIn />
      )}
    </div>
  )
}

function SignIn() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">Inicia sesión</h1>
      <p className="mt-2 text-slate-600">
        Con una cuenta puedes guardar los resultados de las herramientas y descargarlos desde cualquier dispositivo durante 5 días.
      </p>
      <div className="mt-6">
        <GoogleSignIn />
      </div>
      <ul className="mt-6 space-y-2 text-left text-sm text-slate-600">
        <li className="flex gap-2"><ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" /> Solo se guarda lo que tú eliges con «Guardar en mi cuenta».</li>
        <li className="flex gap-2"><Clock className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" /> Los archivos se guardan cifrados y se borran solos a los 5 días.</li>
        <li className="flex gap-2"><UserX className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" /> Puedes borrar tu cuenta y todo su contenido cuando quieras.</li>
      </ul>
      <p className="mt-6 text-xs text-slate-500">
        Al iniciar sesión aceptas los <Link to="/terminos" className="underline">términos</Link> y la{' '}
        <Link to="/privacidad" className="underline">política de privacidad</Link>.
      </p>
    </div>
  )
}

function MyFiles({ user, onLogout }) {
  const navigate = useNavigate()
  const { setUser } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setData(await listFiles())
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const remove = async (file) => {
    if (!window.confirm(`¿Borrar «${file.name}»? No se puede deshacer.`)) return
    try {
      await deleteFile(file.id)
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  const removeAccount = async () => {
    if (!window.confirm('¿Borrar tu cuenta y todos tus archivos guardados? No se puede deshacer.')) return
    try {
      await deleteAccount()
      setUser(null)
      navigate('/')
    } catch (err) {
      setError(err.message)
    }
  }

  const percent = data ? Math.min(100, (data.used / data.quota) * 100) : 0

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Mis archivos</h1>
          <p className="mt-1 text-sm text-slate-500">{user.name ? `${user.name} · ` : ''}{user.email}</p>
        </div>
        <button type="button" onClick={onLogout} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
          <LogOut className="h-4 w-4" aria-hidden="true" /> Cerrar sesión
        </button>
      </div>

      <ErrorNote className="mt-4">{error}</ErrorNote>

      {!data && !error && <Spinner />}
      {data && (
        <>
          <div className="mt-6 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
            <div className="flex justify-between text-sm text-slate-600">
              <span>Espacio usado</span>
              <span>{formatBytes(data.used)} de {formatBytes(data.quota)}</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100} aria-label="Espacio usado">
              <div className="h-full rounded-full bg-brand-600" style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-2 text-xs text-slate-500">Los archivos se guardan cifrados y se borran automáticamente a los {data.ttlDays} días.</p>
          </div>

          {data.files.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-500">
              Aún no has guardado archivos. Usa cualquier herramienta y pulsa «Guardar en mi cuenta» junto al botón de descarga.
            </p>
          ) : (
            <ul className="mt-6 divide-y divide-slate-100 rounded-xl bg-white ring-1 ring-slate-200">
              {data.files.map((f) => {
                const tool = f.tool ? getToolBySlug(f.tool) : null
                return (
                  <li key={f.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <FileText className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800" title={f.name}>{f.name}</p>
                      <p className="text-xs text-slate-500">
                        {formatBytes(f.size)}
                        {tool && <> · <Link to={`/${tool.slug}`} className="hover:underline">{tool.name}</Link></>}
                        {' · '}se borra {timeLeft(f.expiresAt)}
                      </p>
                    </div>
                    <a href={fileUrl(f.id)} download={f.name} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700">
                      <Download className="h-4 w-4" aria-hidden="true" /> Descargar
                    </a>
                    <button type="button" onClick={() => remove(f)} aria-label={`Borrar ${f.name}`} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      <section className="mt-12 border-t border-slate-200 pt-6">
        <h2 className="text-sm font-semibold text-slate-900">Borrar mi cuenta</h2>
        <p className="mt-1 text-sm text-slate-500">Se eliminan tu cuenta, tus sesiones y todos tus archivos guardados.</p>
        <button type="button" onClick={removeAccount} className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50">
          <UserX className="h-4 w-4" aria-hidden="true" /> Borrar mi cuenta
        </button>
      </section>
    </>
  )
}
