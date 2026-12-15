import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { app } from '../../src/app.js'
import { prisma, resetDatabase } from './helpers.js'

let catalog: Awaited<ReturnType<typeof resetDatabase>>

beforeAll(async () => {
  catalog = await resetDatabase()
})
afterAll(async () => {
  await prisma.$disconnect()
})

/** request.agent guarda os cookies entre pedidos, como um browser. */
function newBrowser() {
  return request.agent(app)
}

describe('autenticação (integração)', () => {
  const ana = newBrowser()

  it('regista, guarda a password encriptada e inicia sessão', async () => {
    const res = await ana.post('/api/auth/register').send({ name: 'Ana', email: 'Ana@Exemplo.pt', password: 'segredo123' })
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ name: 'Ana', email: 'ana@exemplo.pt' })
    expect(res.body).not.toHaveProperty('passwordHash')
    expect(res.headers['set-cookie']?.[0]).toMatch(/HttpOnly/)

    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'ana@exemplo.pt' } })
    expect(user.passwordHash).toMatch(/^\$2[aby]\$12\$/) // hash bcrypt, nunca a password
  })

  it('não permite dois registos com o mesmo email (409)', async () => {
    const res = await newBrowser().post('/api/auth/register').send({ name: 'X', email: 'ana@exemplo.pt', password: 'segredo123' })
    expect(res.status).toBe(409)
  })

  it('/me devolve o utilizador da sessão', async () => {
    const res = await ana.get('/api/auth/me')
    expect(res.status).toBe(200)
    expect(res.body.email).toBe('ana@exemplo.pt')
  })

  it('login com password errada e com email inexistente dão a mesma resposta', async () => {
    const wrong = await newBrowser().post('/api/auth/login').send({ email: 'ana@exemplo.pt', password: 'errada123' })
    const unknown = await newBrowser().post('/api/auth/login').send({ email: 'ninguem@exemplo.pt', password: 'errada123' })
    expect(wrong.status).toBe(401)
    expect(unknown.status).toBe(401)
    expect(wrong.body).toEqual(unknown.body)
  })

  it('logout termina a sessão', async () => {
    const browser = newBrowser()
    await browser.post('/api/auth/login').send({ email: 'ana@exemplo.pt', password: 'segredo123' }).expect(200)
    await browser.post('/api/auth/logout').expect(204)
    await browser.get('/api/auth/me').expect(401)
  })
})

describe('configurações (integração)', () => {
  const ana = newBrowser()
  const rui = newBrowser()
  let configId: number

  beforeAll(async () => {
    await ana.post('/api/auth/login').send({ email: 'ana@exemplo.pt', password: 'segredo123' }).expect(200)
    await rui.post('/api/auth/register').send({ name: 'Rui', email: 'rui@exemplo.pt', password: 'segredo123' }).expect(201)
  })

  it('cria uma configuração e o servidor calcula o preço (ignora o preço enviado)', async () => {
    const res = await ana.post('/api/configurations').send({
      name: 'A minha Strada',
      versionId: catalog.strada.versions[0].id,
      colorId: catalog.strada.colors[0].id,
      accessoryIds: [catalog.alarme.id],
      totalPrice: 1,
    })
    expect(res.status).toBe(201)
    expect(res.body.totalPrice).toBe(749000 + 25000 + 28000)
    expect(res.body.model.slug).toBe('strada')
    configId = res.body.id
  })

  it('rejeita cor de outro modelo', async () => {
    const res = await ana.post('/api/configurations').send({
      name: 'x',
      versionId: catalog.strada.versions[0].id,
      colorId: catalog.trail.colors[0].id,
      accessoryIds: [],
    })
    expect(res.status).toBe(400)
  })

  it('rejeita acessório incompatível com o modelo', async () => {
    const res = await ana.post('/api/configurations').send({
      name: 'x',
      versionId: catalog.strada.versions[0].id,
      colorId: catalog.strada.colors[0].id,
      accessoryIds: [catalog.malas.id],
    })
    expect(res.status).toBe(400)
  })

  it('lista só as configurações do próprio utilizador', async () => {
    expect((await ana.get('/api/configurations')).body).toHaveLength(1)
    expect((await rui.get('/api/configurations')).body).toHaveLength(0)
  })

  it('edita (pode mudar de modelo) e recalcula o preço', async () => {
    const res = await ana.put(`/api/configurations/${configId}`).send({
      name: 'Agora é uma Trail',
      versionId: catalog.trail.versions[0].id,
      colorId: catalog.trail.colors[0].id,
      accessoryIds: [catalog.malas.id, catalog.alarme.id],
    })
    expect(res.status).toBe(200)
    expect(res.body.totalPrice).toBe(1249000 + 0 + 69000 + 28000)
    expect(res.body.accessories).toHaveLength(2)
  })

  it('outro utilizador não consegue ver, editar nem apagar (404)', async () => {
    await rui.get(`/api/configurations/${configId}`).expect(404)
    await rui
      .put(`/api/configurations/${configId}`)
      .send({ name: 'hack', versionId: catalog.trail.versions[0].id, colorId: catalog.trail.colors[0].id, accessoryIds: [] })
      .expect(404)
    await rui.delete(`/api/configurations/${configId}`).expect(404)
    // e a configuração continua intacta
    expect((await ana.get(`/api/configurations/${configId}`)).body.name).toBe('Agora é uma Trail')
  })

  it('apaga a configuração e os respetivos acessórios', async () => {
    await ana.delete(`/api/configurations/${configId}`).expect(204)
    await ana.get(`/api/configurations/${configId}`).expect(404)
    expect(await prisma.configurationAccessory.count({ where: { configurationId: configId } })).toBe(0)
  })
})

describe('catálogo (integração)', () => {
  it('lista modelos com o preço "desde" e devolve só os acessórios compatíveis', async () => {
    const list = await request(app).get('/api/models').expect(200)
    expect(list.body.map((m: { slug: string }) => m.slug)).toEqual(['strada', 'trail'])

    const strada = await request(app).get('/api/models/strada/accessories').expect(200)
    expect(strada.body.map((a: { name: string }) => a.name)).toEqual(['Alarme'])
  })
})
