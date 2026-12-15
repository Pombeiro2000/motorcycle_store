import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { app } from '../../src/app.js'
import { defaultKey } from '../../src/services/dichotomousKey.js'
import type { KeyNode } from '../../src/schemas/classification.js'
import { prisma, resetDatabase } from './helpers.js'

/** Escolhas que levam a um dado objeto. */
function pathTo(node: KeyNode, objectId: string): number[] | null {
  for (const [i, option] of node.options.entries()) {
    if (option.next === objectId) return [i]
    if (typeof option.next !== 'string') {
      const rest = pathTo(option.next, objectId)
      if (rest) return [i, ...rest]
    }
  }
  return null
}

const agent = request.agent(app)

beforeAll(async () => {
  await resetDatabase()
  await agent.post('/api/auth/register').send({ name: 'Ana', email: 'ana@x.pt', password: '12345678' }).expect(201)
})
afterAll(() => prisma.$disconnect())

describe('sessão de classificação', () => {
  it('classifica, calcula estatísticas e exporta', async () => {
    const { body: session } = await agent.post('/api/classification/sessions').send({ count: 2 }).expect(201)
    expect(session.observations[0].target).toBeNull() // não revela a resposta

    const stored = await prisma.classificationObservation.findMany({
      where: { sessionId: session.id },
      orderBy: { position: 'asc' },
    })
    const url = (n: number) => `/api/classification/sessions/${session.id}/observations/${n}`
    const right = pathTo(defaultKey.root, stored[0]!.targetId)!
    const otherId = defaultKey.objects.find((o) => o.id !== stored[1]!.targetId)!.id

    await agent.post(url(1)).send({ choices: right }).expect(200)
    await agent.post(url(1)).send({ choices: right }).expect(409)
    const { body: done } = await agent.post(url(2)).send({ choices: pathTo(defaultKey.root, otherId) }).expect(200)
    expect(done.finishedAt).not.toBeNull()
    expect(done).toMatchObject({ total: 2, correct: 1, percentage: 50 })

    const { body: stats } = await agent.get('/api/classification/stats').expect(200)
    expect(stats).toMatchObject({ total: 2, correct: 1, sessionCount: 1 })

    const csv = await agent.get(`/api/classification/export?format=csv&sessionId=${session.id}`).expect(200)
    expect(csv.headers['content-disposition']).toContain('.csv')
    expect(csv.text.trim().split('\r\n')).toHaveLength(3)
    await agent.get('/api/classification/export?format=pdf').expect(200).expect('Content-Type', /pdf/)
    const json = await agent.get('/api/classification/export?format=json').expect(200)
    expect(json.body.rows).toHaveLength(2)
  })

  it('outro utilizador não vê a sessão', async () => {
    const other = request.agent(app)
    await other.post('/api/auth/register').send({ name: 'Rui', email: 'rui@x.pt', password: '12345678' }).expect(201)
    const [session] = (await agent.get('/api/classification/sessions')).body
    await other.get(`/api/classification/sessions/${session.id}`).expect(404)
    await other.get(`/api/classification/export?format=json&sessionId=${session.id}`).expect(404)
  })

  it('aceita regras carregadas pelo utilizador', async () => {
    const key = {
      name: 'Folhas',
      objects: [
        { id: 'a', name: 'Uninérvea', family: 'Folhas' },
        { id: 'b', name: 'Peninérvea', family: 'Folhas' },
      ],
      root: { question: 'Quantas nervuras principais?', options: [{ label: 'Uma só', next: 'a' }, { label: 'Várias', next: 'b' }] },
    }
    const res = await agent.post('/api/classification/sessions').send({ key }).expect(201)
    expect(res.body.keyName).toBe('Folhas')
    expect(res.body.observations).toHaveLength(10)
  })
})
