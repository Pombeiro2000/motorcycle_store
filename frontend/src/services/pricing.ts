import type { Accessory, Color, Version } from '../types'

export type PriceBreakdown = {
  base: number
  color: number
  accessories: number
  total: number
}

/**
 * Preço total da configuração, em cêntimos: versão + cor + soma dos acessórios.
 * Corre no browser a cada escolha, por isso o preço atualiza sem pedidos ao servidor.
 * (Na fase seguinte, o servidor volta a calcular o preço ao guardar, para não confiar no browser.)
 */
export function calculatePrice(version: Version | null, color: Color | null, accessories: Accessory[]): PriceBreakdown {
  const base = version?.basePrice ?? 0
  const colorPrice = color?.extraPrice ?? 0
  const accessoriesPrice = accessories.reduce((sum, a) => sum + a.price, 0)
  return { base, color: colorPrice, accessories: accessoriesPrice, total: base + colorPrice + accessoriesPrice }
}
