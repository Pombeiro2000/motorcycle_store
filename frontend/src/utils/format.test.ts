import { describe, expect, it } from 'vitest'
import { formatPrice } from './format'

// O Intl usa espaços especiais (U+00A0 / U+202F) entre milhares e antes do €; normalizamos para comparar
const plain = (s: string) => s.replace(/[  ]/g, ' ')

describe('formatPrice', () => {
  it('converte cêntimos para euros no formato português', () => {
    expect(plain(formatPrice(749000))).toBe('7490,00 €')
    expect(plain(formatPrice(1249050))).toBe('12 490,50 €')
    expect(plain(formatPrice(0))).toBe('0,00 €')
  })
})
