import type { Prisma } from '../generated/prisma/client.js'
import { HttpError } from '../lib/httpError.js'
import { prisma } from '../lib/prisma.js'
import type { ConfigurationInput } from '../schemas/configuration.js'
import { priceConfiguration } from './pricing.js'

const configurationInclude = {
  version: { include: { model: true } },
  color: true,
  accessories: { include: { accessory: true } },
} satisfies Prisma.ConfigurationInclude

type ConfigurationWithRelations = Prisma.ConfigurationGetPayload<{ include: typeof configurationInclude }>

/** Formato devolvido pela API. */
function toDto(c: ConfigurationWithRelations) {
  const { model, ...version } = c.version
  return {
    id: c.id,
    name: c.name,
    totalPrice: c.totalPrice,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    model: { id: model.id, name: model.name, slug: model.slug, category: model.category },
    version: {
      id: version.id,
      name: version.name,
      basePrice: version.basePrice,
      engineCc: version.engineCc,
      powerHp: version.powerHp,
    },
    color: { id: c.color.id, name: c.color.name, hexCode: c.color.hexCode, extraPrice: c.color.extraPrice },
    accessories: c.accessories
      .map(({ accessory: a }) => ({ id: a.id, name: a.name, category: a.category, price: a.price }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt')),
  }
}

/** Carrega versão, cor e acessórios do catálogo, valida a combinação e devolve o preço total. */
async function computeTotal(input: ConfigurationInput): Promise<number> {
  const [version, color, accessories] = await Promise.all([
    prisma.version.findUnique({ where: { id: input.versionId } }),
    prisma.color.findUnique({ where: { id: input.colorId } }),
    prisma.accessory.findMany({
      where: { id: { in: input.accessoryIds } },
      include: { models: { select: { modelId: true } } },
    }),
  ])
  if (!version) throw new HttpError(400, 'Versão inexistente')
  if (!color) throw new HttpError(400, 'Cor inexistente')
  if (accessories.length !== input.accessoryIds.length) throw new HttpError(400, 'Acessório inexistente')

  const result = priceConfiguration(
    version,
    color,
    accessories.map((a) => ({ id: a.id, price: a.price, compatibleModelIds: a.models.map((m) => m.modelId) })),
  )
  if (!result.ok) throw new HttpError(400, result.error)
  return result.total
}

export async function listConfigurations(userId: number) {
  const rows = await prisma.configuration.findMany({
    where: { userId },
    include: configurationInclude,
    orderBy: { updatedAt: 'desc' },
  })
  return rows.map(toDto)
}

export async function getConfiguration(userId: number, id: number) {
  // Filtrar também por userId: configurações de outros utilizadores dão 404
  const row = await prisma.configuration.findFirst({ where: { id, userId }, include: configurationInclude })
  if (!row) throw new HttpError(404, 'Configuração não encontrada')
  return toDto(row)
}

export async function createConfiguration(userId: number, input: ConfigurationInput) {
  const totalPrice = await computeTotal(input)
  const row = await prisma.configuration.create({
    data: {
      userId,
      name: input.name,
      versionId: input.versionId,
      colorId: input.colorId,
      totalPrice,
      accessories: { create: input.accessoryIds.map((accessoryId) => ({ accessoryId })) },
    },
    include: configurationInclude,
  })
  return toDto(row)
}

export async function updateConfiguration(userId: number, id: number, input: ConfigurationInput) {
  const totalPrice = await computeTotal(input)
  // updateMany com userId garante que só se altera uma configuração do próprio utilizador
  const row = await prisma.$transaction(async (tx) => {
    const { count } = await tx.configuration.updateMany({
      where: { id, userId },
      data: { name: input.name, versionId: input.versionId, colorId: input.colorId, totalPrice },
    })
    if (count === 0) throw new HttpError(404, 'Configuração não encontrada')
    await tx.configurationAccessory.deleteMany({ where: { configurationId: id } })
    await tx.configurationAccessory.createMany({
      data: input.accessoryIds.map((accessoryId) => ({ configurationId: id, accessoryId })),
    })
    return tx.configuration.findUniqueOrThrow({ where: { id }, include: configurationInclude })
  })
  return toDto(row)
}

export async function deleteConfiguration(userId: number, id: number) {
  const { count } = await prisma.configuration.deleteMany({ where: { id, userId } })
  if (count === 0) throw new HttpError(404, 'Configuração não encontrada')
}
