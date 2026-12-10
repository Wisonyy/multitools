import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getSession, logout as apiLogout } from '../services/account.js'

const AuthContext = createContext(null)

/** Estado de la sesión, compartido por toda la web. */
export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: true, enabled: false, googleClientId: null, user: null })

  const refresh = useCallback(async () => {
    const session = await getSession()
    setState({ loading: false, enabled: Boolean(session.enabled), googleClientId: session.googleClientId, user: session.user })
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const value = useMemo(
    () => ({
      ...state,
      refresh,
      setUser: (user) => setState((s) => ({ ...s, user })),
      logout: async () => {
        try {
          await apiLogout()
        } finally {
          setState((s) => ({ ...s, user: null }))
        }
      },
    }),
    [state, refresh],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
