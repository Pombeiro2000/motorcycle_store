import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { signToken } from '../src/lib/auth.js'

// Testes que não precisam de base de dados (validação e autenticação)
describe('API', () => {
  it('devolve 404 em rotas desconhecidas', async () => {
    const res = await request(app).get('/api/nao-existe')
    expect(res.status).toBe(404)
  })

  it('rota protegida sem cookie devolve 401', async () => {
    const res = await request(app).get('/api/auth/me')
    expect(res.status).toBe(401)
  })

  it('rota protegida com token inválido devolve 401', async () => {
    const res = await request(app).get('/api/auth/me').set('Cookie', 'token=invalido')
    expect(res.status).toBe(401)
  })

  it('registo valida a password (mínimo 8 caracteres)', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Ana', email: 'ana@x.pt', password: '123' })
    expect(res.status).toBe(400)
    expect(res.body.details[0].field).toBe('password')
  })

  it('registo valida o email', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Ana', email: 'nao-e-email', password: '12345678' })
    expect(res.status).toBe(400)
    expect(res.body.details[0].field).toBe('email')
  })

  it('login sem dados devolve 400', async () => {
    const res = await request(app).post('/api/auth/login').send({})
    expect(res.status).toBe(400)
  })

  it('configurações exigem sessão', async () => {
    expect((await request(app).get('/api/configurations')).status).toBe(401)
    expect((await request(app).post('/api/configurations').send({})).status).toBe(401)
    expect((await request(app).delete('/api/configurations/1')).status).toBe(401)
  })

  it('valida o body da configuração antes de aceder à base de dados', async () => {
    const res = await request(app)
      .post('/api/configurations')
      .set('Cookie', `token=${signToken(1)}`)
      .send({ name: '', versionId: 'x' })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Dados inválidos')
  })

  it('id de configuração inválido devolve 404', async () => {
    const res = await request(app).get('/api/configurations/abc').set('Cookie', `token=${signToken(1)}`)
    expect(res.status).toBe(404)
  })

  it('logout apaga o cookie', async () => {
    const res = await request(app).post('/api/auth/logout')
    expect(res.status).toBe(204)
    expect(res.headers['set-cookie']?.[0]).toMatch(/^token=;/)
  })
})

describe('tratamento de erros', () => {
  it('JSON mal formado devolve 400', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{mau')
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('JSON inválido')
  })

  it('body demasiado grande devolve 413', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@b.pt', password: 'x'.repeat(200_000) })
    expect(res.status).toBe(413)
  })

  it('base de dados indisponível devolve 503 (sem detalhes internos)', async () => {
    // DATABASE_URL de teste aponta para uma porta sem Postgres
    const res = await request(app).get('/api/models')
    expect(res.status).toBe(503)
    expect(res.body.error).toMatch(/indisponível/)
  })
})
