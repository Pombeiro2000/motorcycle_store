import { HttpError } from '../lib/httpError.js'
import { prisma } from '../lib/prisma.js'

/** Lista de modelos para o catálogo, com o preço "desde" (versão mais barata). */
export async function listModels() {
  const models = await prisma.model.findMany({
    orderBy: { name: 'asc' },
    include: {
      versions: { select: { basePrice: true } },
      colors: { select: { hexCode: true }, orderBy: [{ extraPrice: 'asc' }, { id: 'asc' }] },
    },
  })
  return models.map((m) => ({
    id: m.id,
    name: m.name,
    slug: m.slug,
    category: m.category,
    description: m.description,
    startingPrice: m.versions.length ? Math.min(...m.versions.map((v) => v.basePrice)) : null,
    colorSwatches: m.colors.map((c) => c.hexCode),
  }))
}

/** Modelo completo para o configurador: versões, cores e acessórios compatíveis. */
export async function getModelBySlug(slug: string) {
  const model = await prisma.model.findUnique({
    where: { slug },
    include: {
      versions: { orderBy: { basePrice: 'asc' } },
      colors: { orderBy: [{ extraPrice: 'asc' }, { id: 'asc' }] },
      accessories: { include: { accessory: true } },
    },
  })
  if (!model) throw new HttpError(404, 'Modelo não encontrado')

  return {
    id: model.id,
    name: model.name,
    slug: model.slug,
    category: model.category,
    description: model.description,
    versions: model.versions.map(({ modelId: _m, ...v }) => v),
    colors: model.colors.map(({ modelId: _m, ...c }) => c),
    accessories: model.accessories
      .map(({ accessory }) => accessory)
      .sort((a, b) => a.category.localeCompare(b.category, 'pt') || a.name.localeCompare(b.name, 'pt')),
  }
}
