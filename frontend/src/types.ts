// Tipos das respostas da API. Preços sempre em cêntimos.

export type User = { id: number; name: string; email: string; createdAt: string }

/** GET /api/models */
export type ModelSummary = {
  id: number
  name: string
  slug: string
  category: string
  description: string
  startingPrice: number | null
  colorSwatches: string[]
}

export type Version = {
  id: number
  name: string
  description: string
  basePrice: number
  engineCc: number
  powerHp: number
}

export type Color = { id: number; name: string; hexCode: string; extraPrice: number }

export type Accessory = { id: number; name: string; description: string; category: string; price: number }

/** GET /api/models/:slug */
export type ModelDetail = Omit<ModelSummary, 'startingPrice' | 'colorSwatches'> & {
  versions: Version[]
  colors: Color[]
  accessories: Accessory[]
}

/** GET /api/configurations e /api/configurations/:id */
export type Configuration = {
  id: number
  name: string
  totalPrice: number
  createdAt: string
  updatedAt: string
  model: { id: number; name: string; slug: string; category: string }
  version: Omit<Version, 'description'>
  color: Color
  accessories: Omit<Accessory, 'description'>[]
}

/** Body de POST /api/configurations e PUT /api/configurations/:id */
export type ConfigurationInput = {
  name: string
  versionId: number
  colorId: number
  accessoryIds: number[]
}

// ---------- Classificador (chave dicotómica) ----------

export type KeyNode = { question: string; options: { label: string; next: KeyNode | string }[] }

type KeyObject = { id: string; name: string; family: string }

export type Observation = {
  position: number
  image: string | null
  answered: boolean
  correct: boolean | null
  /** Só vem preenchido depois de responder */
  target: KeyObject | null
  identified: KeyObject | null
  steps: { question: string; answer: string }[]
}

export type Tally = { total: number; correct: number; percentage: number }

export type FamilyStats = Tally & { family: string; share: number }

export type SessionSummary = Tally & {
  id: number
  keyName: string
  createdAt: string
  finishedAt: string | null
  size: number
}

export type SessionDetail = SessionSummary & { root: KeyNode; observations: Observation[]; families: FamilyStats[] }

export type Statistics = Tally & { sessionCount: number; families: FamilyStats[]; sessions: SessionSummary[] }
