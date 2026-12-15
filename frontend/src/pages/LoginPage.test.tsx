import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../services/api'
import { fakeAuth, renderAt } from '../test/utils'
import { LoginPage } from './LoginPage'

describe('LoginPage', () => {
  it('envia email e password e redireciona para "As minhas motas"', async () => {
    const auth = fakeAuth()
    renderAt(<LoginPage />, { path: '/login', auth })

    await userEvent.type(screen.getByLabelText('Email'), 'ana@exemplo.pt')
    await userEvent.type(screen.getByLabelText('Password'), 'segredo123')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(auth.login).toHaveBeenCalledWith('ana@exemplo.pt', 'segredo123')
    expect(await screen.findByText('página /minhas-motas')).toBeInTheDocument()
  })

  it('mostra a mensagem de erro da API', async () => {
    const auth = fakeAuth({ login: vi.fn().mockRejectedValue(new ApiError(401, 'Email ou password incorretos')) })
    renderAt(<LoginPage />, { path: '/login', auth })

    await userEvent.type(screen.getByLabelText('Email'), 'ana@exemplo.pt')
    await userEvent.type(screen.getByLabelText('Password'), 'errada')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Email ou password incorretos')
  })

  it('avisa quando a sessão expirou', () => {
    renderAt(<LoginPage />, { path: '/login', auth: fakeAuth({ sessionExpired: true }) })
    expect(screen.getByText(/sessão expirou/)).toBeInTheDocument()
  })
})
