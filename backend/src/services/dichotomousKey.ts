import defaultKeyData from '../data/chave-motas.json' with { type: 'json' }
import { classificationKeySchema, type ClassificationKey, type KeyNode } from '../schemas/classification.js'

// Lógica da chave dicotómica, sem base de dados (testável isoladamente).

export const defaultKey: ClassificationKey = classificationKeySchema.parse(defaultKeyData)

export type Step = { question: string; answer: string }

/**
 * Percorre a chave com as escolhas do utilizador.
 * Devolve null se o caminho não terminar exatamente num objeto.
 */
export function followPath(root: KeyNode, choices: number[]): { objectId: string; steps: Step[] } | null {
  let node: KeyNode = root
  const steps: Step[] = []
  for (let i = 0; i < choices.length; i++) {
    const option = node.options[choices[i]!]
    if (!option) return null
    steps.push({ question: node.question, answer: option.label })
    if (typeof option.next === 'string') {
      return i === choices.length - 1 ? { objectId: option.next, steps } : null
    }
    node = option.next
  }
  return null
}

/**
 * Escolhe `count` objetos ao acaso. Não repete nenhum enquanto houver objetos por mostrar.
 */
export function drawTargets(
  key: ClassificationKey,
  count: number,
  random: () => number = Math.random,
): { objectId: string; image: string | null }[] {
  const pool: ClassificationKey['objects'] = []
  while (pool.length < count) {
    const round = [...key.objects]
    for (let i = round.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[round[i], round[j]] = [round[j]!, round[i]!]
    }
    pool.push(...round)
  }
  return pool.slice(0, count).map((o) => ({
    objectId: o.id,
    image: o.images.length ? o.images[Math.floor(random() * o.images.length)]! : null,
  }))
}
