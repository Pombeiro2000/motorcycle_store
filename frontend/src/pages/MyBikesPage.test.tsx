import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { savedConfig } from '../test/fixtures'
import { fakeAuth, mockFetch, renderAt, testUser } from '../test/utils'
import { MyBikesPage } from './MyBikesPage'

const auth = fakeAuth({ user: testUser })
const cheap = { ...savedConfig, id: 8, name: 'Barata', totalPrice: 100000, updatedAt: '2026-11-03T10:00:00Z' }

describe('MyBikesPage', () => {
  it('lista as configurações e ordena por preço', async () => {
    mockFetch({ 'GET /api/configurations': { body: [savedConfig, cheap] } })
    renderAt(<MyBikesPage />, { path: '/minhas-motas', auth })

    const names = async () => (await screen.findAllByRole('heading', { level: 2 })).map((h) => h.textContent)
    expect(await names()).toEqual(['Barata', 'A minha Strada']) // mais recentes primeiro

    await userEvent.selectOptions(screen.getByLabelText('Ordenar por'), 'price-desc')
    expect(await names()).toEqual(['A minha Strada', 'Barata'])
  })

  it('apaga depois de confirmar', async () => {
    mockFetch({
      'GET /api/configurations': { body: [savedConfig] },
      'DELETE /api/configurations/7': { status: 204 },
    })
    renderAt(<MyBikesPage />, { path: '/minhas-motas', auth })

    const item = (await screen.findByRole('heading', { name: 'A minha Strada' })).closest('li')!
    await userEvent.click(within(item).getByRole('button', { name: 'Apagar' }))
    await userEvent.click(within(item).getByRole('button', { name: 'Sim, apagar' }))

    expect(await screen.findByText('Ainda não guardou nenhuma configuração.')).toBeInTheDocument()
  })

  it('erro ao carregar mostra "Tentar novamente"', async () => {
    let calls = 0
    mockFetch({
      'GET /api/configurations': () => (++calls === 1 ? { status: 500, body: { error: 'Erro interno do servidor' } } : { body: [] }),
    })
    renderAt(<MyBikesPage />, { path: '/minhas-motas', auth })

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('Ainda não guardou nenhuma configuração.')).toBeInTheDocument()
  })
})
