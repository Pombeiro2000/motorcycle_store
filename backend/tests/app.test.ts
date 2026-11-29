import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { app } from '../src/app.js'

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

  it('logout apaga o cookie', async () => {
    const res = await request(app).post('/api/auth/logout')
    expect(res.status).toBe(204)
    expect(res.headers['set-cookie']?.[0]).toMatch(/^token=;/)
  })
})
