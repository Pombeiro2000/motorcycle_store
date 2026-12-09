import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../context/auth'
import { ErrorBoundary } from './ErrorBoundary'

const navLink = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'bg-zinc-800 text-white' : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'}`

export function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  async function handleLogout() {
    setMenuOpen(false)
    await logout()
    navigate('/')
  }

  const links = (
    <>
      <NavLink to="/classificar" className={navLink} onClick={() => setMenuOpen(false)}>
        Classificar
      </NavLink>
      <NavLink to="/modelos" className={navLink} onClick={() => setMenuOpen(false)}>
        Modelos
      </NavLink>
      {user && (
        <NavLink to="/perfil" className={navLink} onClick={() => setMenuOpen(false)}>
          Perfil
        </NavLink>
      )}
      {user && (
        <NavLink to="/minhas-motas" className={navLink} onClick={() => setMenuOpen(false)}>
          As minhas motas
        </NavLink>
      )}
    </>
  )

  const account = user ? (
    <>
      <span className="truncate px-3 py-2 text-sm text-zinc-400">Olá, {user.name.split(' ')[0]}</span>
      <button type="button" onClick={handleLogout} className="rounded-md px-3 py-2 text-left text-sm font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white">
        Terminar sessão
      </button>
    </>
  ) : (
    <>
      <NavLink to="/login" className={navLink} onClick={() => setMenuOpen(false)}>
        Entrar
      </NavLink>
      <Link to="/registo" onClick={() => setMenuOpen(false)} className="rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700">
        Criar conta
      </Link>
    </>
  )

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900">
      <header className="bg-zinc-900">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3" aria-label="Principal">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold text-white">
            <span className="grid size-8 place-items-center rounded-md bg-red-600 text-sm">MC</span>
            MotoConfig
          </Link>
          <div className="hidden items-center gap-1 md:flex">{links}</div>
          <div className="hidden items-center gap-1 md:flex">{account}</div>
          <button
            type="button"
            className="rounded-md p-2 text-zinc-300 hover:bg-zinc-800 md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="sr-only">Abrir menu</span>
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2">
              <path d={menuOpen ? 'M6 6l12 12M6 18L18 6' : 'M4 7h16M4 12h16M4 17h16'} />
            </svg>
          </button>
        </nav>
        {menuOpen && (
          <div id="mobile-menu" className="flex flex-col gap-1 border-t border-zinc-800 px-4 py-3 md:hidden">
            {links}
            {account}
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {/* key: ao mudar de página, o ErrorBoundary recomeça (um erro numa página não bloqueia as outras) */}
        <ErrorBoundary key={location.pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>

      <footer className="border-t border-zinc-200 py-6 text-center text-xs text-zinc-500">
        MotoConfig: classificador e configurador de motas (projeto académico). Não há venda nem pagamentos online. <a href="/motas/creditos.txt" className="underline">Créditos das fotografias</a>
      </footer>
    </div>
  )
}
