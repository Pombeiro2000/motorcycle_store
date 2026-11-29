import { z } from 'zod'

const id = z.number().int().positive()

export const configurationInputSchema = z.object({
  name: z.string().trim().min(1, 'O nome é obrigatório').max(100),
  versionId: id,
  colorId: id,
  accessoryIds: z
    .array(id)
    .max(50)
    .default([])
    .transform((ids) => [...new Set(ids)]),
})

export type ConfigurationInput = z.infer<typeof configurationInputSchema>

export const idParamSchema = z.coerce.number().int().positive()
