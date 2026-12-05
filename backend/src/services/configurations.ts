import { Prisma } from '../generated/prisma/client.js'
import { HttpError } from '../lib/httpError.js'
import { prisma } from '../lib/prisma.js'
import type { Selection } from '../schemas/configuration.js'

/**
 * Valida as escolhas (a cor e os acessórios têm de pertencer ao modelo da versão)
 * e calcula o preço total em cêntimos.
 */
export async function priceSelection({ versionId, colorId, accessoryIds }: Selection) {
  const version = await prisma.version.findUnique({
    where: { id: versionId },
    include: { model: { select: { id: true, name: true, slug: true } } },
  })
  if (!version) throw new HttpError(400, 'Versão inválida')

  const color = await prisma.color.findUnique({ where: { id: colorId } })
  if (!color || color.modelId !== version.modelId) throw new HttpError(400, 'Cor não disponível para este modelo')

  const compatible = accessoryIds.length
    ? await prisma.modelAccessory.findMany({
        where: { modelId: version.modelId, accessoryId: { in: accessoryIds } },
        include: { accessory: true },
      })
    : []
  if (compatible.length !== accessoryIds.length) {
    throw new HttpError(400, 'Há acessórios que não são compatíveis com este modelo')
  }
  const accessories = compatible
    .map(({ accessory }) => accessory)
    .sort((a, b) => a.category.localeCompare(b.category, 'pt') || a.name.localeCompare(b.name, 'pt'))

  const totalPrice = version.basePrice + color.extraPrice + accessories.reduce((sum, a) => sum + a.price, 0)

  return { model: version.model, version, color, accessories, totalPrice }
}

/** Resumo do preço (para o configurador mostrar sem guardar). */
export async function quote(selection: Selection) {
  const { model, version, color, accessories, totalPrice } = await priceSelection(selection)
  return {
    model,
    version: { id: version.id, name: version.name, basePrice: version.basePrice },
    color: { id: color.id, name: color.name, hexCode: color.hexCode, extraPrice: color.extraPrice },
    accessories: accessories.map(({ id, name, category, price }) => ({ id, name, category, price })),
    totalPrice,
  }
}

const include = {
  version: { include: { model: { select: { id: true, name: true, slug: true } } } },
  color: true,
  accessories: { include: { accessory: true } },
} satisfies Prisma.ConfigurationInclude

type ConfigurationWithRelations = Prisma.ConfigurationGetPayload<{ include: typeof include }>

function toDto(c: ConfigurationWithRelations) {
  return {
    id: c.id,
    name: c.name,
    totalPrice: c.totalPrice,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    model: c.version.model,
    version: { id: c.version.id, name: c.version.name, basePrice: c.version.basePrice },
    color: { id: c.color.id, name: c.color.name, hexCode: c.color.hexCode, extraPrice: c.color.extraPrice },
    accessories: c.accessories
      .map(({ accessory: { id, name, category, price } }) => ({ id, name, category, price }))
      .sort((a, b) => a.category.localeCompare(b.category, 'pt') || a.name.localeCompare(b.name, 'pt')),
  }
}

const notFound = () => new HttpError(404, 'Configuração não encontrada')

export async function listConfigurations(userId: number) {
  const list = await prisma.configuration.findMany({ where: { userId }, include, orderBy: { updatedAt: 'desc' } })
  return list.map(toDto)
}

/** Só devolve configurações do próprio utilizador (as de outros dão 404, para não revelar que existem). */
export async function getConfiguration(userId: number, id: number) {
  const configuration = await prisma.configuration.findFirst({ where: { id, userId }, include })
  if (!configuration) throw notFound()
  return toDto(configuration)
}

export async function createConfiguration(userId: number, data: Selection & { name: string }) {
  const priced = await priceSelection(data)
  try {
    const configuration = await prisma.configuration.create({
      data: {
        userId,
        name: data.name,
        versionId: priced.version.id,
        colorId: priced.color.id,
        totalPrice: priced.totalPrice,
        accessories: { create: priced.accessories.map((a) => ({ accessoryId: a.id })) },
      },
      include,
    })
    return toDto(configuration)
  } catch (err) {
    // O utilizador do token já não existe (conta apagada)
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
      throw new HttpError(401, 'Sessão inválida ou expirada')
    }
    throw err
  }
}

export async function updateConfiguration(userId: number, id: number, data: Selection & { name: string }) {
  const existing = await prisma.configuration.findFirst({ where: { id, userId }, select: { id: true } })
  if (!existing) throw notFound()

  const priced = await priceSelection(data)
  const configuration = await prisma.configuration.update({
    where: { id },
    data: {
      name: data.name,
      versionId: priced.version.id,
      colorId: priced.color.id,
      totalPrice: priced.totalPrice,
      // Substitui a lista de acessórios pela nova
      accessories: { deleteMany: {}, create: priced.accessories.map((a) => ({ accessoryId: a.id })) },
    },
    include,
  })
  return toDto(configuration)
}

export async function deleteConfiguration(userId: number, id: number) {
  const { count } = await prisma.configuration.deleteMany({ where: { id, userId } })
  if (count === 0) throw notFound()
}
