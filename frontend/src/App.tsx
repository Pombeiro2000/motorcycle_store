import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { btn } from './components/styles'
import { AuthProvider } from './context/AuthContext'
import { CatalogPage } from './pages/CatalogPage'
import { ConfigurationDetailPage } from './pages/ConfigurationDetailPage'
import { ConfiguratorPage } from './pages/ConfiguratorPage'
import { LoginPage } from './pages/LoginPage'
import { MyBikesPage } from './pages/MyBikesPage'
import { RegisterPage } from './pages/RegisterPage'

function NotFoundPage() {
  return (
    <div className="space-y-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Página não encontrada</h1>
      <Link to="/" className={btn.secondary}>
        Ir para o início
      </Link>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Todas as páginas partilham o Layout (barra de navegação + rodapé) */}
          <Route element={<Layout />}>
            {/* Públicas */}
            <Route index element={<CatalogPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="registo" element={<RegisterPage />} />

            {/* Só para utilizadores autenticados */}
            <Route element={<ProtectedRoute />}>
              {/* key diferente: ao passar de "nova" para "editar" a página começa do zero */}
              <Route path="configurador/:slug" element={<ConfiguratorPage key="new" />} />
              <Route path="minhas-motas" element={<MyBikesPage />} />
              <Route path="minhas-motas/:id" element={<ConfigurationDetailPage />} />
              <Route path="minhas-motas/:id/editar" element={<ConfiguratorPage key="edit" />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
