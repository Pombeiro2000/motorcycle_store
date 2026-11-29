import { rateLimit } from 'express-rate-limit'
import { env } from '../lib/env.js'

/**
 * Limita tentativas de login/registo por IP, para dificultar ataques de força bruta às passwords.
 * 20 pedidos a cada 15 minutos; depois disso a API responde 429.
 */
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.AUTH_RATE_LIMIT,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: { error: 'Demasiadas tentativas. Aguarde alguns minutos e tente novamente.' },
})
