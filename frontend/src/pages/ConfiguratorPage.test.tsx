import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { savedConfig, strada, stradaSummary } from '../test/fixtures'
import { fakeAuth, mockFetch, renderAt, testUser } from '../test/utils'
import { formatPrice } from '../utils/format'
import { ConfiguratorPage } from './ConfiguratorPage'

const auth = fakeAuth({ user: testUser })

/** O total aparece no resumo e na barra fixa de telemóvel; ambos têm de coincidir. */
function expectTotal(cents: number) {
  // O Intl usa espaços especiais no preço; comparamos o texto com os espaços normalizados
  const normalize = (s: string) => s.replace(/\s+/g, ' ').trim()
  const expected = normalize(formatPrice(cents))
  const matches = screen.getAllByText((_, el) => !!el && el.children.length === 0 && normalize(el.textContent ?? '') === expected)
  expect(matches.length).toBeGreaterThanOrEqual(2)
}

describe('ConfiguratorPage: nova configuração', () => {
  it('atualiza o preço total em tempo real a cada escolha', async () => {
    mockFetch({
      'GET /api/models': { body: [stradaSummary] },
      'GET /api/models/strada-700': { body: strada },
    })
    renderAt(<ConfiguratorPage />, { path: '/configurador/:slug', url: '/configurador/strada-700', auth })

    expect(await screen.findByRole('heading', { name: 'Strada 700' })).toBeInTheDocument()
    expectTotal(749000) // Base + Preto (sem custo)

    await userEvent.click(screen.getByRole('radio', { name: /Sport/ }))
    expectTotal(829000)

    await userEvent.click(screen.getByRole('radio', { name: /Vermelho Corsa/ }))
    expectTotal(829000 + 25000)

    await userEvent.click(screen.getByRole('checkbox', { name: /Alarme/ }))
    expectTotal(829000 + 25000 + 28000)

    await userEvent.click(screen.getByRole('checkbox', { name: /Alarme/ })) // desmarcar
    expectTotal(829000 + 25000)
  })

  it('guarda com POST (sem enviar o preço) e abre o detalhe', async () => {
    const fetch = mockFetch({
      'GET /api/models': { body: [stradaSummary] },
      'GET /api/models/strada-700': { body: strada },
      'POST /api/configurations': { status: 201, body: savedConfig },
    })
    renderAt(<ConfiguratorPage />, { path: '/configurador/:slug', url: '/configurador/strada-700', auth })

    await userEvent.click(await screen.findByRole('radio', { name: /Sport/ }))
    await userEvent.click(screen.getByRole('checkbox', { name: /Alarme/ }))
    expect(screen.getByLabelText('Nome da configuração')).toHaveValue('Strada 700 Sport') // nome sugerido
    await userEvent.click(screen.getByRole('button', { name: 'Guardar configuração' }))

    expect(await screen.findByText('página /minhas-motas/:id')).toBeInTheDocument()
    const post = fetch.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(JSON.parse(post[1]!.body as string)).toEqual({
      name: 'Strada 700 Sport',
      versionId: 2,
      colorId: 1,
      accessoryIds: [15],
    })
  })

  it('mostra o erro do servidor ao guardar e permite tentar de novo', async () => {
    mockFetch({
      'GET /api/models': { body: [stradaSummary] },
      'GET /api/models/strada-700': { body: strada },
      'POST /api/configurations': { status: 400, body: { error: 'A cor escolhida não está disponível para este modelo' } },
    })
    renderAt(<ConfiguratorPage />, { path: '/configurador/:slug', url: '/configurador/strada-700', auth })

    await userEvent.click(await screen.findByRole('button', { name: 'Guardar configuração' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('A cor escolhida não está disponível')
    expect(screen.getByRole('button', { name: 'Guardar configuração' })).toBeEnabled()
  })

  it('erro ao carregar o modelo mostra "Tentar novamente"', async () => {
    let calls = 0
    mockFetch({
      'GET /api/models': { body: [stradaSummary] },
      'GET /api/models/strada-700': () => (++calls === 1 ? { status: 503, body: { error: 'Serviço temporariamente indisponível' } } : { body: strada }),
    })
    renderAt(<ConfiguratorPage />, { path: '/configurador/:slug', url: '/configurador/strada-700', auth })

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByRole('heading', { name: 'Strada 700' })).toBeInTheDocument()
  })

  it('modelo inexistente mostra "Modelo não encontrado"', async () => {
    mockFetch({
      'GET /api/models': { body: [] },
      'GET /api/models/nao-existe': { status: 404, body: { error: 'Modelo não encontrado' } },
    })
    renderAt(<ConfiguratorPage />, { path: '/configurador/:slug', url: '/configurador/nao-existe', auth })
    expect(await screen.findByRole('alert')).toHaveTextContent('Modelo não encontrado')
  })
})

describe('ConfiguratorPage: editar', () => {
  it('pré-preenche as escolhas guardadas e grava com PUT', async () => {
    const fetch = mockFetch({
      'GET /api/models': { body: [stradaSummary] },
      'GET /api/configurations/7': { body: savedConfig },
      'GET /api/models/strada-700': { body: strada },
      'PUT /api/configurations/7': { body: savedConfig },
    })
    renderAt(<ConfiguratorPage />, { path: '/minhas-motas/:id/editar', url: '/minhas-motas/7/editar', auth })

    expect(await screen.findByRole('radio', { name: /Sport/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: /Vermelho Corsa/ })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: /Alarme/ })).toBeChecked()
    expect(screen.getByLabelText('Nome da configuração')).toHaveValue('A minha Strada')
    expectTotal(savedConfig.totalPrice)

    await userEvent.click(screen.getByRole('checkbox', { name: /Saco de depósito/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar alterações' }))

    await waitFor(() => expect(fetch.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(true))
    const put = fetch.mock.calls.find(([, init]) => init?.method === 'PUT')!
    expect(JSON.parse(put[1]!.body as string).accessoryIds.sort((a: number, b: number) => a - b)).toEqual([3, 15])
  })
})
