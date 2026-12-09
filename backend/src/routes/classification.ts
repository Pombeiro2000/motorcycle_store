import { Router } from 'express'
import { HttpError } from '../lib/httpError.js'
import { currentUserId, requireAuth } from '../middleware/requireAuth.js'
import { answerSchema, createSessionSchema, exportQuerySchema } from '../schemas/classification.js'
import { idParamSchema } from '../schemas/configuration.js'
import { answer, createSession, exportRows, getSession, listSessions, statistics } from '../services/classification.js'
import { defaultKey } from '../services/dichotomousKey.js'
import { toCsv, toPdf } from '../services/export.js'

export const classificationRouter = Router()

function numericParam(value: string): number {
  const parsed = idParamSchema.safeParse(value)
  if (!parsed.success) throw new HttpError(404, 'Sessão de classificação não encontrada')
  return parsed.data
}

// Chave por omissão: pública, serve de exemplo para quem quiser carregar regras próprias
classificationRouter.get('/key', (_req, res) => {
  res.json(defaultKey)
})

classificationRouter.use(requireAuth)

classificationRouter.get('/sessions', async (req, res) => {
  res.json(await listSessions(currentUserId(req)))
})

classificationRouter.post('/sessions', async (req, res) => {
  const { count, key } = createSessionSchema.parse(req.body ?? {})
  res.status(201).json(await createSession(currentUserId(req), count, key))
})

classificationRouter.get('/sessions/:id', async (req, res) => {
  res.json(await getSession(currentUserId(req), numericParam(req.params.id)))
})

classificationRouter.post('/sessions/:id/observations/:position', async (req, res) => {
  const id = numericParam(req.params.id)
  const position = numericParam(req.params.position)
  const { choices } = answerSchema.parse(req.body)
  res.json(await answer(currentUserId(req), id, position, choices))
})

classificationRouter.get('/stats', async (req, res) => {
  res.json(await statistics(currentUserId(req)))
})

classificationRouter.get('/export', async (req, res) => {
  const { format, sessionId } = exportQuerySchema.parse(req.query)
  const data = await exportRows(currentUserId(req), sessionId)
  const name = sessionId ? `classificacao-sessao-${sessionId}` : 'classificacao-completa'
  res.attachment(`${name}.${format}`)

  if (format === 'csv') res.type('text/csv; charset=utf-8').send(toCsv(data))
  else if (format === 'pdf') res.type('application/pdf').send(await toPdf(data))
  else res.json(data)
})
