import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Substitui o Prisma por funções falsas: assim testamos as rotas sem base de dados
const findMany = vi.fn()
const findUnique = vi.fn()
vi.mock('../src/lib/prisma.js', () => ({ prisma: { model: { findMany, findUnique } } }))

const { app } = await import('../src/app.js')

const strada = {
  id: 1,
  name: 'Strada 700',
  slug: 'strada-700',
  category: 'Naked',
  description: '…',
  versions: [
    { id: 1, modelId: 1, name: 'Base', description: '', basePrice: 749000, engineCc: 689, powerHp: 73 },
    { id: 2, modelId: 1, name: 'Sport', description: '', basePrice: 829000, engineCc: 689, powerHp: 80 },
  ],
  colors: [{ id: 1, modelId: 1, name: 'Preto', hexCode: '#111111', extraPrice: 0 }],
  accessories: [
    { accessory: { id: 2, name: 'Alarme', description: '', category: 'Segurança', price: 28000 } },
    { accessory: { id: 1, name: 'Ecrã alto', description: '', category: 'Conforto', price: 18000 } },
  ],
}

beforeEach(() => vi.clearAllMocks())

describe('catálogo', () => {
  it('GET /api/models devolve o preço "desde" (versão mais barata)', async () => {
    findMany.mockResolvedValue([{ ...strada, colors: [{ hexCode: '#111111' }] }])
    const res = await request(app).get('/api/models')
    expect(res.status).toBe(200)
    expect(res.body[0]).toMatchObject({ slug: 'strada-700', startingPrice: 749000, colorSwatches: ['#111111'] })
  })

  it('GET /api/models/:slug devolve versões, cores e acessórios (ordenados por categoria)', async () => {
    findUnique.mockResolvedValue(strada)
    const res = await request(app).get('/api/models/strada-700')
    expect(res.status).toBe(200)
    expect(res.body.versions).toHaveLength(2)
    expect(res.body.versions[0]).not.toHaveProperty('modelId')
    expect(res.body.accessories.map((a: { category: string }) => a.category)).toEqual(['Conforto', 'Segurança'])
  })

  it('rotas parciais devolvem só a parte pedida', async () => {
    findUnique.mockResolvedValue(strada)
    const versions = await request(app).get('/api/models/strada-700/versions')
    const colors = await request(app).get('/api/models/strada-700/colors')
    const accessories = await request(app).get('/api/models/strada-700/accessories')
    expect(versions.body).toHaveLength(2)
    expect(colors.body[0].name).toBe('Preto')
    expect(accessories.body).toHaveLength(2)
  })

  it('modelo inexistente devolve 404', async () => {
    findUnique.mockResolvedValue(null)
    const res = await request(app).get('/api/models/nao-existe')
    expect(res.status).toBe(404)
    expect(res.body.error).toBe('Modelo não encontrado')
  })

  it('o catálogo é público (não exige sessão)', async () => {
    findMany.mockResolvedValue([])
    const res = await request(app).get('/api/models')
    expect(res.status).toBe(200)
  })
})
