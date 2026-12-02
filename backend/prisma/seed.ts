import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client.js'

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) })

async function main() {
  await prisma.item.deleteMany()
  await prisma.item.createMany({
    data: [{ name: 'Item 1' }, { name: 'Item 2' }, { name: 'Item 3' }],
  })
  console.log('Seed concluído')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
