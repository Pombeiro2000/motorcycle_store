import type { RequestHandler } from 'express'
import { AUTH_COOKIE, verifyToken } from '../lib/auth.js'
import { HttpError } from '../lib/httpError.js'

declare global {
  namespace Express {
    interface Request {
      userId?: number
    }
  }
}

/** Exige um JWT válido no cookie; coloca o id do utilizador em req.userId. */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const token: unknown = req.cookies?.[AUTH_COOKIE]
  const userId = typeof token === 'string' ? verifyToken(token) : null
  if (!userId) throw new HttpError(401, 'Sessão inválida ou expirada')
  req.userId = userId
  next()
}

/** Para usar depois de requireAuth. */
export function currentUserId(req: { userId?: number }): number {
  if (!req.userId) throw new HttpError(401, 'Sessão inválida ou expirada')
  return req.userId
}
