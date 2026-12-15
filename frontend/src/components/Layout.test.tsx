import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { fakeAuth, renderAt, testUser } from '../test/utils'
import { Layout } from './Layout'

describe('Layout (barra de navegação)', () => {
  it('sem sessão mostra "Entrar" e "Criar conta"', () => {
    renderAt(<Layout />)
    expect(screen.getAllByRole('link', { name: 'Entrar' })[0]).toBeInTheDocument()
    expect(screen.queryByText('Terminar sessão')).not.toBeInTheDocument()
  })

  it('com sessão mostra o nome e "Terminar sessão", que faz logout', async () => {
    const auth = fakeAuth({ user: testUser })
    renderAt(<Layout />, { auth })
    expect(screen.getByText('Olá, Ana')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'As minhas motas' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Terminar sessão' }))
    expect(auth.logout).toHaveBeenCalledOnce()
  })
})
