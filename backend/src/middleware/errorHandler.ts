import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'
import { Prisma } from '../generated/prisma/client.js'
import { HttpError } from '../lib/httpError.js'

/**
 * Último middleware do Express: transforma qualquer erro numa resposta JSON { error, details? }
 * com o código HTTP adequado. Erros inesperados dão 500 sem expor detalhes internos ao cliente.
 */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  // 400: dados inválidos (validação Zod), com o campo e a mensagem de cada problema
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Dados inválidos',
      details: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    })
    return
  }

  // Erros lançados de propósito nas rotas/serviços: new HttpError(404, '...')
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message })
    return
  }

  // Erros do body-parser (express.json)
  if (typeof err === 'object' && err !== null && 'type' in err) {
    if (err.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'JSON inválido' })
      return
    }
    if (err.type === 'entity.too.large') {
      res.status(413).json({ error: 'Pedido demasiado grande' })
      return
    }
  }

  // Erros conhecidos do Prisma (https://www.prisma.io/docs/orm/reference/error-reference)
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2025') {
      res.status(404).json({ error: 'Registo não encontrado' })
      return
    }
    if (err.code === 'P2003') {
      res.status(409).json({ error: 'O registo está associado a outros dados e não pode ser alterado' })
      return
    }
  }

  // Base de dados em baixo ou inacessível
  if (err instanceof Prisma.PrismaClientInitializationError || isConnectionError(err)) {
    console.error(`[${req.method} ${req.originalUrl}] base de dados indisponível:`, (err as Error).message)
    res.status(503).json({ error: 'Serviço temporariamente indisponível. Tente novamente dentro de momentos.' })
    return
  }

  console.error(`[${req.method} ${req.originalUrl}]`, err)
  res.status(500).json({ error: 'Erro interno do servidor' })
}

function isConnectionError(err: unknown): boolean {
  if (!(err instanceof Error)) return false
  const code = (err as { code?: unknown }).code
  return code === 'ECONNREFUSED' || code === 'ENOTFOUND' || code === 'ETIMEDOUT' || code === 'P1001'
}
