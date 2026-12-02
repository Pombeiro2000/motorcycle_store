import { Router } from 'express'
import { getModelBySlug, listModels } from '../services/catalog.js'

// Catálogo público (não exige sessão)
export const modelsRouter = Router()

// Lista de motas com o preço "desde" e as cores disponíveis
modelsRouter.get('/', async (_req, res) => {
  res.json(await listModels())
})

// Mota completa: versões, cores e acessórios compatíveis num só pedido.
// É esta a rota que o configurador usa, para calcular o preço sem mais pedidos ao servidor.
modelsRouter.get('/:slug', async (req, res) => {
  res.json(await getModelBySlug(req.params.slug))
})

// Rotas parciais, para quem só precisa de uma parte (devolvem o mesmo que a rota acima, separado)
modelsRouter.get('/:slug/versions', async (req, res) => {
  res.json((await getModelBySlug(req.params.slug)).versions)
})

modelsRouter.get('/:slug/colors', async (req, res) => {
  res.json((await getModelBySlug(req.params.slug)).colors)
})

modelsRouter.get('/:slug/accessories', async (req, res) => {
  res.json((await getModelBySlug(req.params.slug)).accessories)
})
