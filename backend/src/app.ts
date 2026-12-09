import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './lib/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { authRateLimit } from './middleware/rateLimit.js'
import { requestLogger } from './middleware/requestLogger.js'
import { authRouter } from './routes/auth.js'
import { classificationRouter } from './routes/classification.js'
import { configurationsRouter } from './routes/configurations.js'
import { healthRouter } from './routes/health.js'
import { modelsRouter } from './routes/models.js'

export const app = express()

app.disable('x-powered-by')
app.set('trust proxy', env.TRUST_PROXY) // atrás do nginx: usar o IP real do cliente
app.use(requestLogger)
app.use(helmet()) // cabeçalhos HTTP de segurança
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true })) // credentials: permite enviar o cookie
app.use(express.json({ limit: '100kb' })) // lê o body JSON dos pedidos para req.body
app.use(cookieParser()) // lê os cookies para req.cookies

app.use('/api/health', healthRouter)
app.use('/api/auth/login', authRateLimit)
app.use('/api/auth/register', authRateLimit)
app.use('/api/auth', authRouter)
app.use('/api/classification', classificationRouter) // classificador de motas
app.use('/api/models', modelsRouter) // catálogo público
app.use('/api/configurations', configurationsRouter) // exige sessão

app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' })
})

// Tem de ser o último: recebe todos os erros lançados nas rotas
app.use(errorHandler)
