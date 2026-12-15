import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { mockFetch, renderAt } from '../test/utils'
import type { Observation, SessionDetail } from '../types'
import { SessionPage } from './SessionPage'

const pending: Observation = {
  position: 1,
  image: '/motas/m01.jpg',
  answered: false,
  correct: null,
  target: null,
  identified: null,
  steps: [],
}

const session: SessionDetail = {
  id: 5,
  keyName: 'Teste',
  createdAt: '2026-12-09T10:00:00Z',
  finishedAt: null,
  size: 1,
  total: 0,
  correct: 0,
  percentage: 0,
  families: [],
  observations: [pending],
  root: {
    question: 'É uma scooter?',
    options: [
      { label: 'Sim', next: 'scooter' },
      {
        label: 'Não',
        next: {
          question: 'Tem carenagem?',
          options: [
            { label: 'Com carenagem', next: 'desportiva' },
            { label: 'Sem carenagem', next: 'naked' },
          ],
        },
      },
    ],
  },
}

const naked = { id: 'naked', name: 'Naked', family: 'Estrada' }

describe('SessionPage', () => {
  it('guia por decisões binárias e mostra o objeto identificado', async () => {
    const fetch = mockFetch({
      'GET /api/classification/sessions/5': { body: session },
      'POST /api/classification/sessions/5/observations/1': {
        body: {
          ...session,
          observations: [{ ...pending, answered: true, correct: true, target: naked, identified: naked }],
        },
      },
    })
    renderAt(<SessionPage />, { path: '/classificar/:id', url: '/classificar/5' })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: /Não/ }))
    expect(screen.getByRole('heading', { name: 'Tem carenagem?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Sem carenagem/ }))

    expect(await screen.findByRole('heading', { name: 'Identificaste: Naked' })).toBeInTheDocument()
    expect(fetch.mock.calls.at(-1)?.[1]?.body).toBe(JSON.stringify({ choices: [1, 1] }))
  })
})
