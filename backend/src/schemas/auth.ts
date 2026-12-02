import { z } from 'zod'

const email = z.string().trim().toLowerCase().email('Email inválido').max(254)

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'O nome é obrigatório').max(100),
  email,
  // bcrypt só considera os primeiros 72 bytes
  password: z.string().min(8, 'A password tem de ter pelo menos 8 caracteres').max(72),
})

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'A password é obrigatória').max(72),
})
