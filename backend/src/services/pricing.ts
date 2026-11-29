// Regras de preço e de compatibilidade, sem acesso à base de dados (fáceis de testar).

export type PricedVersion = { modelId: number; basePrice: number }
export type PricedColor = { modelId: number; extraPrice: number }
export type PricedAccessory = { id: number; price: number; compatibleModelIds: number[] }

export type PricingResult = { ok: true; total: number } | { ok: false; error: string }

/**
 * Valida que a cor e os acessórios pertencem ao modelo da versão
 * e calcula o preço total em cêntimos: versão + cor + Σ acessórios.
 */
export function priceConfiguration(
  version: PricedVersion,
  color: PricedColor,
  accessories: PricedAccessory[],
): PricingResult {
  if (color.modelId !== version.modelId) {
    return { ok: false, error: 'A cor escolhida não está disponível para este modelo' }
  }
  const incompatible = accessories.find((a) => !a.compatibleModelIds.includes(version.modelId))
  if (incompatible) {
    return { ok: false, error: 'Um dos acessórios escolhidos não é compatível com este modelo' }
  }
  const total = version.basePrice + color.extraPrice + accessories.reduce((sum, a) => sum + a.price, 0)
  return { ok: true, total }
}
