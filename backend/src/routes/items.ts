import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'

export const itemsRouter = Router()

itemsRouter.get('/', async (_req, res) => {
  const items = await prisma.item.findMany({ orderBy: { id: 'asc' } })
  res.json(items)
})

const createItemSchema = z.object({ name: z.string().min(1) })

itemsRouter.post('/', async (req, res) => {
  const data = createItemSchema.parse(req.body)
  const item = await prisma.item.create({ data })
  res.status(201).json(item)
})
