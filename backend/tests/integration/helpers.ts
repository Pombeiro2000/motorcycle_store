import { prisma } from '../../src/lib/prisma.js'

/** Apaga todos os dados e cria um catálogo mínimo e previsível para os testes. */
export async function resetDatabase() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE configuration_accessories, configurations, model_accessories, accessories, colors, versions, models, users RESTART IDENTITY CASCADE',
  )

  const [alarme, malas] = await Promise.all([
    prisma.accessory.create({ data: { name: 'Alarme', description: '', category: 'Segurança', price: 28000 } }),
    prisma.accessory.create({ data: { name: 'Malas', description: '', category: 'Bagagem', price: 69000 } }),
  ])

  const strada = await prisma.model.create({
    data: {
      name: 'Strada',
      slug: 'strada',
      category: 'Naked',
      description: '',
      versions: { create: [{ name: 'Base', description: '', basePrice: 749000, engineCc: 689, powerHp: 73 }] },
      colors: { create: [{ name: 'Vermelho', hexCode: '#c00', extraPrice: 25000 }] },
      accessories: { create: [{ accessoryId: alarme.id }] }, // as malas NÃO servem na Strada
    },
    include: { versions: true, colors: true },
  })

  const trail = await prisma.model.create({
    data: {
      name: 'Trail',
      slug: 'trail',
      category: 'Trail',
      description: '',
      versions: { create: [{ name: 'Base', description: '', basePrice: 1249000, engineCc: 888, powerHp: 95 }] },
      colors: { create: [{ name: 'Areia', hexCode: '#888', extraPrice: 0 }] },
      accessories: { create: [{ accessoryId: alarme.id }, { accessoryId: malas.id }] },
    },
    include: { versions: true, colors: true },
  })

  return { strada, trail, alarme, malas }
}

export { prisma }
