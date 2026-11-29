import { describe, expect, it } from 'vitest'
import { priceConfiguration } from '../src/services/pricing.js'

const version = { modelId: 1, basePrice: 749000 }
const color = { modelId: 1, extraPrice: 25000 }

describe('priceConfiguration', () => {
  it('soma versão + cor + acessórios', () => {
    const result = priceConfiguration(version, color, [
      { id: 1, price: 14900, compatibleModelIds: [1, 2] },
      { id: 2, price: 5900, compatibleModelIds: [1] },
    ])
    expect(result).toEqual({ ok: true, total: 749000 + 25000 + 14900 + 5900 })
  })

  it('aceita configuração sem acessórios', () => {
    expect(priceConfiguration(version, color, [])).toEqual({ ok: true, total: 774000 })
  })

  it('rejeita cor de outro modelo', () => {
    const result = priceConfiguration(version, { modelId: 2, extraPrice: 0 }, [])
    expect(result.ok).toBe(false)
  })

  it('rejeita acessório incompatível com o modelo', () => {
    const result = priceConfiguration(version, color, [{ id: 3, price: 100, compatibleModelIds: [2] }])
    expect(result.ok).toBe(false)
  })
})
