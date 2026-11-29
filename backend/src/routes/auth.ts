import bcrypt from 'bcryptjs'
import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../lib/db.js'

export const authRouter = Router()

// 1. Regras de validação
const registerSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8).max(72),
  name: z.string().trim().min(1).max(100).optional(),
})

authRouter.post('/register', async (req, res) => {
  // 1. Validar
  const { email, password, name } = registerSchema.parse(req.body)

  // 2. Hash da password
  const passwordHash = await bcrypt.hash(password, 12)

  // 3. Guardar
  try {
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, name)
       VALUES ($1, $2, $3)
       RETURNING id, email, name, created_at`,
      [email, passwordHash, name ?? null],
    )

    // 4. Responder
    res.status(201).json({ user: result.rows[0] })
  } catch (err) {
    // 23505 = código do Postgres para "violação de UNIQUE"
    if (err instanceof Error && 'code' in err && err.code === '23505') {
      res.status(409).json({ error: 'Email já registado' })
      return
    }
    throw err
  }
})