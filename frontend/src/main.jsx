import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './hooks/useAuth.jsx'
import './index.css'
import { initConsent } from './services/consent.js'

// Las páginas generadas para Google traen sus propias etiquetas en <head>; React pone las suyas (componente Seo)
document.querySelectorAll('[data-prerender]').forEach((el) => el.remove())

// Google Tag Manager solo se carga si el visitante aceptó las cookies (y si VITE_GTM_ID está configurado)
initConsent()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
