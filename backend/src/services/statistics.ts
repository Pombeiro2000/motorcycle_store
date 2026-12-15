// Estatísticas das observações (funções puras).

export type AnsweredObservation = { family: string; correct: boolean }

export type Tally = { total: number; correct: number; percentage: number }

const percentage = (part: number, total: number) => (total === 0 ? 0 : Math.round((part / total) * 1000) / 10)

export function tally(observations: AnsweredObservation[]): Tally {
  const correct = observations.filter((o) => o.correct).length
  return { total: observations.length, correct, percentage: percentage(correct, observations.length) }
}

/** Resultados por família; `share` é a % das observações que pertencem a essa família. */
export function byFamily(observations: AnsweredObservation[]) {
  const groups = new Map<string, AnsweredObservation[]>()
  for (const o of observations) groups.set(o.family, [...(groups.get(o.family) ?? []), o])
  return [...groups]
    .map(([family, list]) => ({ family, ...tally(list), share: percentage(list.length, observations.length) }))
    .sort((a, b) => a.family.localeCompare(b.family, 'pt'))
}
