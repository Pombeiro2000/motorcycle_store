import type { RequestHandler } from 'express'
import { env } from '../lib/env.js'

/** Escreve uma linha por pedido: método, caminho, código de resposta e duração. */
export const requestLogger: RequestHandler = (req, res, next) => {
  if (env.NODE_ENV === 'test') return next()
  const start = performance.now()
  res.on('finish', () => {
    const ms = (performance.now() - start).toFixed(0)
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`)
  })
  next()
}
