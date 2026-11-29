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
