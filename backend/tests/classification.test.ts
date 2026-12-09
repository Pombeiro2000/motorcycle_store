import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { classificationKeySchema, type KeyNode } from '../src/schemas/classification.js'
import { defaultKey, drawTargets, followPath } from '../src/services/dichotomousKey.js'
import { toCsv, toPdf, type ExportData } from '../src/services/export.js'
import { byFamily, tally } from '../src/services/statistics.js'

/** Todos os caminhos possíveis da chave. */
function paths(node: KeyNode, prefix: number[] = []): { choices: number[]; objectId: string }[] {
  return node.options.flatMap((o, i) =>
    typeof o.next === 'string' ? [{ choices: [...prefix, i], objectId: o.next }] : paths(o.next, [...prefix, i]),
  )
}

describe('chave dicotómica', () => {
  it('identifica cada um dos 12 tipos por um único caminho', () => {
    const all = paths(defaultKey.root)
    expect(all.map((p) => p.objectId).sort()).toEqual(defaultKey.objects.map((o) => o.id).sort())
    for (const p of all) expect(followPath(defaultKey.root, p.choices)?.objectId).toBe(p.objectId)
  })

  it('rejeita caminhos incompletos ou demasiado longos', () => {
    const [first] = paths(defaultKey.root)
    expect(followPath(defaultKey.root, first!.choices.slice(0, -1))).toBeNull()
    expect(followPath(defaultKey.root, [...first!.choices, 0])).toBeNull()
  })

  it('sorteia objetos sem repetir', () => {
    const drawn = drawTargets(defaultKey, 10)
    expect(new Set(drawn.map((d) => d.objectId)).size).toBe(10)
  })

  it('só aceita regras com exatamente duas alternativas', () => {
    const key = structuredClone(defaultKey) as unknown as { root: { options: unknown[] } }
    key.root.options.push({ label: 'terceira', next: 'naked' })
    expect(classificationKeySchema.safeParse(key).success).toBe(false)
  })

  it('rejeita regras que apontam para objetos inexistentes', () => {
    const key = structuredClone(defaultKey)
    key.objects.pop()
    expect(classificationKeySchema.safeParse(key).success).toBe(false)
  })
})

describe('estatísticas', () => {
  const observations = [
    { family: 'Estrada', correct: true },
    { family: 'Estrada', correct: false },
    { family: 'Urbanas', correct: true },
  ]

  it('calcula totais e percentagem', () => {
    expect(tally(observations)).toEqual({ total: 3, correct: 2, percentage: 66.7 })
    expect(tally([])).toEqual({ total: 0, correct: 0, percentage: 0 })
  })

  it('agrupa por família', () => {
    expect(byFamily(observations)[0]).toEqual({ family: 'Estrada', total: 2, correct: 1, percentage: 50, share: 66.7 })
  })
})

describe('exportação', () => {
  const data: ExportData = {
    user: { name: 'Ana', email: 'ana@x.pt' },
    generatedAt: '2026-12-09T10:00:00.000Z',
    summary: { total: 1, correct: 1, percentage: 100 },
    families: [{ family: 'Estrada', total: 1, correct: 1, percentage: 100, share: 100 }],
    rows: [
      {
        sessionId: 1,
        position: 1,
        answeredAt: '2026-12-09T10:00:00.000Z',
        object: '=HYPERLINK("x")',
        family: 'Estrada',
        identified: 'Naked; azul',
        correct: true,
        decisions: 5,
      },
    ],
  }

  it('CSV protege contra fórmulas e separadores', () => {
    const csv = toCsv(data)
    expect(csv).toContain('"\'=HYPERLINK(""x"")"')
    expect(csv).toContain('"Naked; azul"')
  })

  it('gera um PDF', async () => {
    expect((await toPdf(data)).subarray(0, 4).toString()).toBe('%PDF')
  })
})

describe('API de classificação', () => {
  it('a chave é pública e as sessões exigem sessão iniciada', async () => {
    expect((await request(app).get('/api/classification/key')).status).toBe(200)
    expect((await request(app).get('/api/classification/sessions')).status).toBe(401)
    expect((await request(app).get('/api/classification/export?format=csv')).status).toBe(401)
  })
})
