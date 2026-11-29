import { describe, expect, it } from 'vitest'
import { strada } from '../test/fixtures'
import { calculatePrice } from './pricing'

describe('calculatePrice', () => {
  it('soma versão + cor + acessórios (em cêntimos)', () => {
    const result = calculatePrice(strada.versions[1], strada.colors[1], strada.accessories)
    expect(result).toEqual({ base: 829000, color: 25000, accessories: 28000 + 14900, total: 829000 + 25000 + 42900 })
  })

  it('sem acessórios e com cor de série', () => {
    expect(calculatePrice(strada.versions[0], strada.colors[0], []).total).toBe(749000)
  })

  it('enquanto nada está escolhido, o total é 0', () => {
    expect(calculatePrice(null, null, []).total).toBe(0)
  })
})
