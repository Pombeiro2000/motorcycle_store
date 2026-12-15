import { z } from 'zod'

/** Nó da chave dicotómica: uma pergunta com exatamente duas alternativas. */
export type KeyNode = {
  question: string
  options: [KeyOption, KeyOption]
}
/** `next` é outra pergunta ou o id do objeto identificado. */
export type KeyOption = { label: string; next: KeyNode | string }

const text = z.string().trim().min(1).max(300)

const nodeSchema: z.ZodType<KeyNode> = z.lazy(() =>
  z.object({
    question: text,
    options: z.tuple([optionSchema, optionSchema], { error: 'Cada pergunta tem de ter exatamente 2 alternativas' }),
  }),
)
const optionSchema: z.ZodType<KeyOption> = z.lazy(() => z.object({ label: text, next: z.union([nodeSchema, text]) }))

const imageUrl = z
  .string()
  .max(500)
  .regex(/^(\/motas\/[\w-]+\.(jpg|png|webp)|https:\/\/\S+)$/, 'A imagem tem de ser um endereço https://')

const objectSchema = z.object({
  id: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1).max(100),
  family: z.string().trim().min(1).max(100),
  images: z.array(imageUrl).max(10).default([]),
})

function leaves(node: KeyNode): string[] {
  return node.options.flatMap((o) => (typeof o.next === 'string' ? [o.next] : leaves(o.next)))
}

export const classificationKeySchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    objects: z.array(objectSchema).min(2).max(100),
    root: nodeSchema,
  })
  .superRefine((key, ctx) => {
    const ids = new Set(key.objects.map((o) => o.id))
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message })
    if (ids.size !== key.objects.length) fail('Há objetos com o id repetido')

    const reachable = new Set(leaves(key.root))
    for (const id of reachable) if (!ids.has(id)) fail(`A chave aponta para um objeto inexistente: ${id}`)
    for (const id of ids) if (!reachable.has(id)) fail(`Nenhum caminho da chave leva ao objeto: ${id}`)
  })

export type ClassificationKey = z.infer<typeof classificationKeySchema>

export const createSessionSchema = z.object({
  /** Número de objetos a classificar */
  count: z.number().int().min(1).max(20).default(10),
  /** Regras carregadas pelo utilizador; sem elas usa-se a chave de motas */
  key: classificationKeySchema.optional(),
})

/** Escolhas feitas, da primeira pergunta até ao objeto: 0 = primeira alternativa, 1 = segunda. */
export const answerSchema = z.object({
  choices: z.array(z.union([z.literal(0), z.literal(1)])).min(1).max(100),
})

export const exportQuerySchema = z.object({
  format: z.enum(['json', 'csv', 'pdf']),
  sessionId: z.coerce.number().int().positive().optional(),
})
