import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AuthContext } from '../context/auth'
import { fakeAuth, testUser } from '../test/utils'
import { ProtectedRoute } from './ProtectedRoute'

function renderProtected(auth = fakeAuth()) {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={['/minhas-motas']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/minhas-motas" element={<p>conteúdo privado</p>} />
          </Route>
          <Route path="/login" element={<p>página de login</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('ProtectedRoute', () => {
  it('sem sessão, redireciona para o login', () => {
    renderProtected()
    expect(screen.getByText('página de login')).toBeInTheDocument()
    expect(screen.queryByText('conteúdo privado')).not.toBeInTheDocument()
  })

  it('com sessão, mostra a página', () => {
    renderProtected(fakeAuth({ user: testUser }))
    expect(screen.getByText('conteúdo privado')).toBeInTheDocument()
  })

  it('enquanto verifica a sessão, mostra "A carregar…"', () => {
    renderProtected(fakeAuth({ loading: true }))
    expect(screen.getByRole('status')).toHaveTextContent('A carregar')
  })
})
