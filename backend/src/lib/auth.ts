import bcrypt from 'bcryptjs'
import type { CookieOptions } from 'express'
import jwt from 'jsonwebtoken'
import { env } from './env.js'

export const AUTH_COOKIE = 'token'
const BCRYPT_ROUNDS = 12

export function hashPassword(password: string) {
  return bcrypt.hash(password, BCRYPT_ROUNDS)
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash)
}

type TokenPayload = { sub: string }

export function signToken(userId: number) {
  return jwt.sign({ sub: String(userId) } satisfies TokenPayload, env.JWT_SECRET, {
    expiresIn: `${env.JWT_EXPIRES_HOURS}h`,
    algorithm: 'HS256',
  })
}

/** Devolve o id do utilizador, ou null se o token for inválido/expirado. */
export function verifyToken(token: string): number | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] })
    if (typeof payload === 'string') return null
    const id = Number(payload.sub)
    return Number.isInteger(id) && id > 0 ? id : null
  } catch {
    return null
  }
}

export const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.COOKIE_SECURE,
  path: '/',
}

export const cookieMaxAgeMs = env.JWT_EXPIRES_HOURS * 60 * 60 * 1000
