import { z } from 'zod'

const id = z.coerce.number().int().positive()

export const idParamSchema = z.object({ id })

// O preço nunca vem do cliente: é sempre calculado no servidor a partir das escolhas.
export const selectionSchema = z.object({
  versionId: id,
  colorId: id,
  accessoryIds: z
    .array(id)
    .max(50)
    .default([])
    .transform((ids) => [...new Set(ids)]), // ignora repetidos
})

export const configurationSchema = selectionSchema.extend({
  name: z.string().trim().min(1, 'O nome é obrigatório').max(100),
})

export type Selection = z.infer<typeof selectionSchema>
