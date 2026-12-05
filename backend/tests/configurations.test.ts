import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Prisma falso: testamos as rotas e as regras de preço sem base de dados
const db = vi.hoisted(() => ({
  version: { findUnique: vi.fn() },
  color: { findUnique: vi.fn() },
  modelAccessory: { findMany: vi.fn() },
  configuration: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    deleteMany: vi.fn(),
  },
}))
vi.mock('../src/lib/prisma.js', () => ({ prisma: db }))

const { app } = await import('../src/app.js')
const { signToken } = await import('../src/lib/auth.js')

const cookie = `token=${signToken(7)}`
const model = { id: 1, name: 'Strada 700', slug: 'strada-700' }
const version = { id: 2, modelId: 1, name: 'Sport', description: '', basePrice: 829000, engineCc: 689, powerHp: 80, model }
const color = { id: 3, modelId: 1, name: 'Vermelho', hexCode: '#c00000', extraPrice: 25000 }
const alarme = { id: 10, name: 'Alarme', description: '', category: 'Segurança', price: 28000 }
const ecra = { id: 11, name: 'Ecrã alto', description: '', category: 'Conforto', price: 18000 }

const saved = {
  id: 5,
  userId: 7,
  versionId: 2,
  colorId: 3,
  name: 'A minha Strada',
  totalPrice: 900000,
  createdAt: new Date('2026-12-01T10:00:00Z'),
  updatedAt: new Date('2026-12-01T10:00:00Z'),
  version,
  color,
  accessories: [{ accessory: alarme }, { accessory: ecra }],
}

const body = { name: 'A minha Strada', versionId: 2, colorId: 3, accessoryIds: [10, 11, 10] }

function mockCatalog() {
  db.version.findUnique.mockResolvedValue(version)
  db.color.findUnique.mockResolvedValue(color)
  db.modelAccessory.findMany.mockResolvedValue([{ accessory: alarme }, { accessory: ecra }])
}

beforeEach(() => vi.resetAllMocks())

describe('configurações', () => {
  it('todas as rotas exigem sessão', async () => {
    const responses = await Promise.all([
      request(app).get('/api/configurations'),
      request(app).get('/api/configurations/5'),
      request(app).post('/api/configurations').send(body),
      request(app).put('/api/configurations/5').send(body),
      request(app).delete('/api/configurations/5'),
      request(app).post('/api/configurations/quote').send(body),
    ])
    expect(responses.map((r) => r.status)).toEqual([401, 401, 401, 401, 401, 401])
  })

  it('POST /quote calcula o preço: versão + cor + acessórios', async () => {
    mockCatalog()
    const res = await request(app).post('/api/configurations/quote').set('Cookie', cookie).send(body)
    expect(res.status).toBe(200)
    expect(res.body.totalPrice).toBe(829000 + 25000 + 28000 + 18000)
    expect(res.body.model.slug).toBe('strada-700')
    expect(res.body.accessories.map((a: { name: string }) => a.name)).toEqual(['Ecrã alto', 'Alarme'])
    // Os repetidos são ignorados antes de consultar a base de dados
    expect(db.modelAccessory.findMany.mock.calls[0][0].where.accessoryId.in).toEqual([10, 11])
  })

  it('rejeita uma cor de outro modelo', async () => {
    mockCatalog()
    db.color.findUnique.mockResolvedValue({ ...color, modelId: 99 })
    const res = await request(app).post('/api/configurations').set('Cookie', cookie).send(body)
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Cor não disponível para este modelo')
    expect(db.configuration.create).not.toHaveBeenCalled()
  })

  it('rejeita acessórios incompatíveis com o modelo', async () => {
    mockCatalog()
    db.modelAccessory.findMany.mockResolvedValue([{ accessory: alarme }])
    const res = await request(app).post('/api/configurations').set('Cookie', cookie).send(body)
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/não são compatíveis/)
  })

  it('rejeita uma versão inexistente', async () => {
    mockCatalog()
    db.version.findUnique.mockResolvedValue(null)
    const res = await request(app).post('/api/configurations').set('Cookie', cookie).send(body)
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Versão inválida')
  })

  it('valida o body (nome obrigatório)', async () => {
    const res = await request(app).post('/api/configurations').set('Cookie', cookie).send({ ...body, name: '  ' })
    expect(res.status).toBe(400)
    expect(res.body.details[0].field).toBe('name')
  })

  it('POST cria a configuração com o preço calculado no servidor (ignora totalPrice do cliente)', async () => {
    mockCatalog()
    db.configuration.create.mockResolvedValue(saved)
    const res = await request(app)
      .post('/api/configurations')
      .set('Cookie', cookie)
      .send({ ...body, totalPrice: 1 })
    expect(res.status).toBe(201)
    const { data } = db.configuration.create.mock.calls[0][0]
    expect(data).toMatchObject({ userId: 7, versionId: 2, colorId: 3, totalPrice: 900000 })
    expect(data.accessories.create).toHaveLength(2)
    expect(res.body).toMatchObject({ id: 5, totalPrice: 900000, model: { slug: 'strada-700' } })
    expect(res.body.version).not.toHaveProperty('model')
  })

  it('GET lista só as configurações do utilizador', async () => {
    db.configuration.findMany.mockResolvedValue([saved])
    const res = await request(app).get('/api/configurations').set('Cookie', cookie)
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(db.configuration.findMany.mock.calls[0][0].where).toEqual({ userId: 7 })
  })

  it('GET /:id de outro utilizador (ou inexistente) devolve 404', async () => {
    db.configuration.findFirst.mockResolvedValue(null)
    const res = await request(app).get('/api/configurations/5').set('Cookie', cookie)
    expect(res.status).toBe(404)
    expect(db.configuration.findFirst.mock.calls[0][0].where).toEqual({ id: 5, userId: 7 })
  })

  it('GET /:id com id inválido devolve 400', async () => {
    const res = await request(app).get('/api/configurations/abc').set('Cookie', cookie)
    expect(res.status).toBe(400)
  })

  it('PUT atualiza e substitui os acessórios', async () => {
    mockCatalog()
    db.configuration.findFirst.mockResolvedValue({ id: 5 })
    db.configuration.update.mockResolvedValue(saved)
    const res = await request(app).put('/api/configurations/5').set('Cookie', cookie).send(body)
    expect(res.status).toBe(200)
    const { where, data } = db.configuration.update.mock.calls[0][0]
    expect(where).toEqual({ id: 5 })
    expect(data.accessories.deleteMany).toEqual({})
    expect(data.totalPrice).toBe(900000)
  })

  it('PUT de configuração alheia devolve 404 sem alterar nada', async () => {
    db.configuration.findFirst.mockResolvedValue(null)
    const res = await request(app).put('/api/configurations/5').set('Cookie', cookie).send(body)
    expect(res.status).toBe(404)
    expect(db.configuration.update).not.toHaveBeenCalled()
  })

  it('DELETE apaga só se for do utilizador', async () => {
    db.configuration.deleteMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 })
    const ok = await request(app).delete('/api/configurations/5').set('Cookie', cookie)
    const missing = await request(app).delete('/api/configurations/6').set('Cookie', cookie)
    expect(ok.status).toBe(204)
    expect(missing.status).toBe(404)
    expect(db.configuration.deleteMany.mock.calls[0][0].where).toEqual({ id: 5, userId: 7 })
  })
})
