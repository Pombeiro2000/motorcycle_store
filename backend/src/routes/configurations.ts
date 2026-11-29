import { Router, type Request } from 'express'
import { HttpError } from '../lib/httpError.js'
import { currentUserId, requireAuth } from '../middleware/requireAuth.js'
import { configurationInputSchema, idParamSchema } from '../schemas/configuration.js'
import {
  createConfiguration,
  deleteConfiguration,
  getConfiguration,
  listConfigurations,
  updateConfiguration,
} from '../services/configurations.js'

export const configurationsRouter = Router()

configurationsRouter.use(requireAuth)

function configurationId(req: Request<{ id: string }>): number {
  const parsed = idParamSchema.safeParse(req.params.id)
  if (!parsed.success) throw new HttpError(404, 'Configuração não encontrada')
  return parsed.data
}

configurationsRouter.get('/', async (req, res) => {
  res.json(await listConfigurations(currentUserId(req)))
})

configurationsRouter.get('/:id', async (req, res) => {
  res.json(await getConfiguration(currentUserId(req), configurationId(req)))
})

configurationsRouter.post('/', async (req, res) => {
  const input = configurationInputSchema.parse(req.body)
  res.status(201).json(await createConfiguration(currentUserId(req), input))
})

configurationsRouter.put('/:id', async (req, res) => {
  const id = configurationId(req)
  const input = configurationInputSchema.parse(req.body)
  res.json(await updateConfiguration(currentUserId(req), id, input))
})

configurationsRouter.delete('/:id', async (req, res) => {
  await deleteConfiguration(currentUserId(req), configurationId(req))
  res.status(204).end()
})
