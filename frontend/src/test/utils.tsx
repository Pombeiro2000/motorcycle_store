import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { vi } from 'vitest'
import { AuthContext, type AuthContextValue } from '../context/auth'
import type { User } from '../types'

export const testUser: User = { id: 1, name: 'Ana Silva', email: 'ana@exemplo.pt', createdAt: '2026-01-01T00:00:00Z' }

/** Valor falso do AuthContext: por omissão, sem sessão. */
export function fakeAuth(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    user: null,
    loading: false,
    sessionExpired: false,
    login: vi.fn(async () => {}),
    register: vi.fn(async () => {}),
    logout: vi.fn(async () => {}),
    ...overrides,
  }
}

/**
 * Desenha `element` na rota `path`, com o URL inicial `url`.
 * Rotas extra (ex.: '/login') mostram só o nome, para confirmar redirecionamentos.
 */
type RenderOptions = { path?: string; url?: string; auth?: AuthContextValue; extraRoutes?: string[] }

export function renderAt(element: ReactElement, options: RenderOptions = {}) {
  const {
    path = '/',
    url = path,
    auth = fakeAuth(),
    extraRoutes = ['/login', '/minhas-motas', '/minhas-motas/:id', '/'],
  } = options
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path={path} element={element} />
          {extraRoutes
            .filter((r) => r !== path)
            .map((r) => (
              <Route key={r} path={r} element={<p>página {r}</p>} />
            ))}
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

type FakeResponse = { status?: number; body?: unknown }
type Handler = FakeResponse | ((init: RequestInit | undefined) => FakeResponse)

/**
 * Substitui o fetch do browser. Chave: "MÉTODO /caminho" (ex.: "GET /api/models").
 * Devolve o mock para se poder verificar que pedidos foram feitos.
 */
export function mockFetch(routes: Record<string, Handler>) {
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${String(input)}`
    const handler = routes[key]
    if (!handler) return new Response(JSON.stringify({ error: `sem mock para ${key}` }), { status: 500 })
    const { status = 200, body } = typeof handler === 'function' ? handler(init) : handler
    return new Response(status === 204 ? null : JSON.stringify(body ?? {}), { status })
  })
  vi.stubGlobal('fetch', fn)
  return fn
}
