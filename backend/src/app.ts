import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './lib/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { healthRouter } from './routes/health.js'
import { authRouter } from './routes/auth.js'

export const app = express()

app.use(helmet())
app.use(cors({ origin: env.CORS_ORIGIN }))
app.use(express.json())

app.use('/api/health', healthRouter)
app.use('/api/auth',authRouter)

app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' })
})
app.use(errorHandler)
