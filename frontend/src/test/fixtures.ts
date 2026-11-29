import type { Configuration, ModelDetail, ModelSummary } from '../types'

export const stradaSummary: ModelSummary = {
  id: 1,
  name: 'Strada 700',
  slug: 'strada-700',
  category: 'Naked',
  description: 'Naked leve e ágil.',
  startingPrice: 749000,
  colorSwatches: ['#1f1f22', '#c8102e'],
}

export const strada: ModelDetail = {
  id: 1,
  name: 'Strada 700',
  slug: 'strada-700',
  category: 'Naked',
  description: 'Naked leve e ágil.',
  versions: [
    { id: 1, name: 'Base', description: 'Série', basePrice: 749000, engineCc: 689, powerHp: 73 },
    { id: 2, name: 'Sport', description: 'Mais potência', basePrice: 829000, engineCc: 689, powerHp: 80 },
  ],
  colors: [
    { id: 1, name: 'Preto Mate', hexCode: '#1f1f22', extraPrice: 0 },
    { id: 3, name: 'Vermelho Corsa', hexCode: '#c8102e', extraPrice: 25000 },
  ],
  accessories: [
    { id: 15, name: 'Alarme', description: 'Com sensor', category: 'Segurança', price: 28000 },
    { id: 3, name: 'Saco de depósito', description: '15 L', category: 'Bagagem', price: 14900 },
  ],
}

export const savedConfig: Configuration = {
  id: 7,
  name: 'A minha Strada',
  totalPrice: 829000 + 25000 + 28000,
  createdAt: '2026-11-01T10:00:00Z',
  updatedAt: '2026-11-02T10:00:00Z',
  model: { id: 1, name: 'Strada 700', slug: 'strada-700', category: 'Naked' },
  version: { id: 2, name: 'Sport', basePrice: 829000, engineCc: 689, powerHp: 80 },
  color: { id: 3, name: 'Vermelho Corsa', hexCode: '#c8102e', extraPrice: 25000 },
  accessories: [{ id: 15, name: 'Alarme', category: 'Segurança', price: 28000 }],
}
