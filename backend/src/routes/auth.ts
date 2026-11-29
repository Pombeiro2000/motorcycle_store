import { Router, type Response } from 'express'
import { Prisma } from '../generated/prisma/client.js'
import {
  AUTH_COOKIE,
  cookieMaxAgeMs,
  cookieOptions,
  hashPassword,
  signToken,
  verifyPassword,
} from '../lib/auth.js'
import { HttpError } from '../lib/httpError.js'
import { prisma } from '../lib/prisma.js'
import { currentUserId, requireAuth } from '../middleware/requireAuth.js'
import { loginSchema, registerSchema } from '../schemas/auth.js'

export const authRouter = Router()

const publicUser = { id: true, name: true, email: true, createdAt: true } as const

// Hash usado quando o email não existe, para o login demorar o mesmo tempo
// e não revelar que emails estão registados.
const dummyHash = hashPassword('dummy-password-for-timing')

function setAuthCookie(res: Response, userId: number) {
  res.cookie(AUTH_COOKIE, signToken(userId), { ...cookieOptions, maxAge: cookieMaxAgeMs })
}

authRouter.post('/register', async (req, res) => {
  const data = registerSchema.parse(req.body)
  try {
    const user = await prisma.user.create({
      data: { name: data.name, email: data.email, passwordHash: await hashPassword(data.password) },
      select: publicUser,
    })
    setAuthCookie(res, user.id)
    res.status(201).json(user)
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new HttpError(409, 'Já existe uma conta com este email')
    }
    throw err
  }
})

authRouter.post('/login', async (req, res) => {
  const { email, password } = loginSchema.parse(req.body)
  const user = await prisma.user.findUnique({ where: { email } })
  const valid = await verifyPassword(password, user?.passwordHash ?? (await dummyHash))
  if (!user || !valid) throw new HttpError(401, 'Email ou password incorretos')

  setAuthCookie(res, user.id)
  res.json({ id: user.id, name: user.name, email: user.email, createdAt: user.createdAt })
})

// Não exige sessão válida: terminar sessão deve funcionar mesmo com o token expirado
authRouter.post('/logout', (_req, res) => {
  res.clearCookie(AUTH_COOKIE, cookieOptions)
  res.status(204).end()
})

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: currentUserId(req) }, select: publicUser })
  if (!user) {
    res.clearCookie(AUTH_COOKIE, cookieOptions)
    throw new HttpError(401, 'Sessão inválida ou expirada')
  }
  res.json(user)
})
