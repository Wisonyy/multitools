import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import CategoryPage from './pages/CategoryPage.jsx'
import ToolPage from './pages/ToolPage.jsx'
import LegalPage from './pages/LegalPage.jsx'
import NotFound from './pages/NotFound.jsx'
import AccountPage from './pages/AccountPage.jsx'

/**
 * Rutas de la aplicación (URLs amigables):
 *   /                     -> página principal
 *   /categoria/:id        -> herramientas de una categoría
 *   /privacidad, /terminos, /cookies -> páginas legales
 *   /cuenta               -> iniciar sesión y «Mis archivos»
 *   /:slug                -> cada herramienta (ej. /unir-pdf)
 */
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="categoria/:categoryId" element={<CategoryPage />} />
        <Route path="acerca-de" element={<LegalPage page="acerca-de" />} />
        <Route path="privacidad" element={<LegalPage page="privacidad" />} />
        <Route path="terminos" element={<LegalPage page="terminos" />} />
        <Route path="cookies" element={<LegalPage page="cookies" />} />
        <Route path="cuenta" element={<AccountPage />} />
        <Route path=":slug" element={<ToolPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
