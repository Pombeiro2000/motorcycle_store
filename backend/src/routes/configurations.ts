import { Router } from 'express'
import { currentUserId, requireAuth } from '../middleware/requireAuth.js'
import { configurationSchema, idParamSchema, selectionSchema } from '../schemas/configuration.js'
import {
  createConfiguration,
  deleteConfiguration,
  getConfiguration,
  listConfigurations,
  quote,
  updateConfiguration,
} from '../services/configurations.js'

// Configurador e configurações guardadas: tudo exige sessão
export const configurationsRouter = Router()
configurationsRouter.use(requireAuth)

// Calcula o preço de uma combinação sem a guardar (valida versão, cor e acessórios)
configurationsRouter.post('/quote', async (req, res) => {
  res.json(await quote(selectionSchema.parse(req.body)))
})

configurationsRouter.get('/', async (req, res) => {
  res.json(await listConfigurations(currentUserId(req)))
})

configurationsRouter.get('/:id', async (req, res) => {
  const { id } = idParamSchema.parse(req.params)
  res.json(await getConfiguration(currentUserId(req), id))
})

configurationsRouter.post('/', async (req, res) => {
  const data = configurationSchema.parse(req.body)
  res.status(201).json(await createConfiguration(currentUserId(req), data))
})

configurationsRouter.put('/:id', async (req, res) => {
  const { id } = idParamSchema.parse(req.params)
  const data = configurationSchema.parse(req.body)
  res.json(await updateConfiguration(currentUserId(req), id, data))
})

configurationsRouter.delete('/:id', async (req, res) => {
  const { id } = idParamSchema.parse(req.params)
  await deleteConfiguration(currentUserId(req), id)
  res.status(204).end()
})
