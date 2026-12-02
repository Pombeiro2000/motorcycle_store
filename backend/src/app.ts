import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './lib/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { healthRouter } from './routes/health.js'
import { itemsRouter } from './routes/items.js'

export const app = express()

app.use(helmet())
app.use(cors({ origin: env.CORS_ORIGIN }))
app.use(express.json())

app.use('/api/health', healthRouter)
app.use('/api/items', itemsRouter)

app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' })
})

app.use(errorHandler)
