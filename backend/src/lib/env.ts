import 'dotenv/config'
import { z } from 'zod'

const DEV_JWT_SECRET = 'dev-only-secret-change-me-in-production-please'

const schema = z
  .object({
    DATABASE_URL: z.string().url(),
    PORT: z.coerce.number().default(4000),
    CORS_ORIGIN: z.string().default('http://localhost:5173'),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    JWT_SECRET: z.string().min(1).optional(),
    // Validade do token e do cookie, em horas
    JWT_EXPIRES_HOURS: z.coerce.number().int().positive().default(24),
    // Máximo de pedidos de login/registo por IP a cada 15 minutos
    AUTH_RATE_LIMIT: z.coerce.number().int().positive().default(20),
    // Número de proxies à frente da API (nginx = 1). Necessário para o IP real e cookies Secure.
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    // Por omissão o cookie só é "Secure" em produção (HTTPS)
    COOKIE_SECURE: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => (v === undefined ? undefined : v === 'true')),
  })
  .transform((e) => ({
    ...e,
    JWT_SECRET: e.JWT_SECRET ?? DEV_JWT_SECRET,
    COOKIE_SECURE: e.COOKIE_SECURE ?? e.NODE_ENV === 'production',
  }))
  .refine((e) => e.NODE_ENV !== 'production' || (e.JWT_SECRET !== DEV_JWT_SECRET && e.JWT_SECRET.length >= 32), {
    message: 'Em produção, JWT_SECRET é obrigatório e tem de ter pelo menos 32 caracteres',
    path: ['JWT_SECRET'],
  })

export const env = schema.parse(process.env)
