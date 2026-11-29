import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '../src/generated/prisma/client.js'

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) })

// Catálogo de exemplo (modelos fictícios). Preços em cêntimos.
const eur = (value: number) => Math.round(value * 100)

type SeedModel = {
  name: string
  slug: string
  category: string
  description: string
  versions: { name: string; description: string; basePrice: number; engineCc: number; powerHp: number }[]
  colors: { name: string; hexCode: string; extraPrice: number }[]
  accessories: string[] // nomes dos acessórios compatíveis
}

const accessories = [
  { name: 'Malas laterais rígidas', category: 'Bagagem', price: eur(690), description: 'Par de malas laterais com 2 × 30 L, fecho com chave.' },
  { name: 'Top case 45 L', category: 'Bagagem', price: eur(390), description: 'Mala traseira com capacidade para um capacete integral.' },
  { name: 'Saco de depósito', category: 'Bagagem', price: eur(149), description: 'Saco magnético de 15 L com bolsa para telemóvel.' },
  { name: 'Punhos aquecidos', category: 'Conforto', price: eur(240), description: 'Três níveis de temperatura, comando no punho esquerdo.' },
  { name: 'Banco de conforto', category: 'Conforto', price: eur(320), description: 'Espuma de alta densidade e revestimento antiderrapante.' },
  { name: 'Ecrã alto', category: 'Conforto', price: eur(180), description: 'Maior proteção do vento em viagem.' },
  { name: 'Cruise control', category: 'Conforto', price: eur(450), description: 'Mantém a velocidade em autoestrada.' },
  { name: 'Barras de proteção do motor', category: 'Proteção', price: eur(260), description: 'Protegem o motor e as carenagens em caso de queda.' },
  { name: 'Proteção de cárter', category: 'Proteção', price: eur(210), description: 'Placa em alumínio para condução fora de estrada.' },
  { name: 'Protetores de mãos', category: 'Proteção', price: eur(130), description: 'Protegem as mãos do vento e de ramos.' },
  { name: 'Escape desportivo', category: 'Desempenho', price: eur(1150), description: 'Escape homologado em titânio, mais leve e com som mais encorpado.' },
  { name: 'Quickshifter', category: 'Desempenho', price: eur(390), description: 'Passagens de caixa para cima e para baixo sem embraiagem.' },
  { name: 'Suporte para telemóvel', category: 'Tecnologia', price: eur(59), description: 'Suporte com carregamento USB-C.' },
  { name: 'Sistema de navegação GPS', category: 'Tecnologia', price: eur(520), description: 'Navegador com mapas da Europa e ligação Bluetooth.' },
  { name: 'Alarme', category: 'Segurança', price: eur(280), description: 'Alarme com sensor de movimento e localização.' },
]

const models: SeedModel[] = [
  {
    name: 'Strada 700',
    slug: 'strada-700',
    category: 'Naked',
    description: 'Naked leve e ágil, pensada para a cidade e para estradas de montanha.',
    versions: [
      { name: 'Base', description: 'Equipamento de série completo para o dia a dia.', basePrice: eur(7490), engineCc: 689, powerHp: 73 },
      { name: 'Sport', description: 'Suspensão ajustável e modos de condução.', basePrice: eur(8290), engineCc: 689, powerHp: 80 },
      { name: 'Premium', description: 'Quickshifter de série, painel TFT e travões de alta gama.', basePrice: eur(9190), engineCc: 689, powerHp: 80 },
    ],
    colors: [
      { name: 'Preto Mate', hexCode: '#1f1f22', extraPrice: 0 },
      { name: 'Branco Glaciar', hexCode: '#e8e8e4', extraPrice: 0 },
      { name: 'Vermelho Corsa', hexCode: '#c8102e', extraPrice: eur(250) },
      { name: 'Azul Petróleo', hexCode: '#1d4e63', extraPrice: eur(250) },
    ],
    accessories: [
      'Saco de depósito', 'Banco de conforto', 'Barras de proteção do motor', 'Escape desportivo',
      'Quickshifter', 'Suporte para telemóvel', 'Alarme', 'Punhos aquecidos',
    ],
  },
  {
    name: 'Tempesta 1000',
    slug: 'tempesta-1000',
    category: 'Desportiva',
    description: 'Desportiva de alto desempenho, nascida na pista e homologada para estrada.',
    versions: [
      { name: 'Base', description: 'Eletrónica completa com controlo de tração.', basePrice: eur(15990), engineCc: 998, powerHp: 190 },
      { name: 'R', description: 'Suspensão semiativa e jantes forjadas.', basePrice: eur(18490), engineCc: 998, powerHp: 205 },
      { name: 'RS', description: 'Componentes em carbono e afinação de pista.', basePrice: eur(21990), engineCc: 998, powerHp: 214 },
    ],
    colors: [
      { name: 'Vermelho Corsa', hexCode: '#c8102e', extraPrice: 0 },
      { name: 'Preto Carbono', hexCode: '#26262b', extraPrice: eur(400) },
      { name: 'Amarelo Solar', hexCode: '#f2b705', extraPrice: eur(600) },
    ],
    accessories: [
      'Escape desportivo', 'Quickshifter', 'Saco de depósito', 'Barras de proteção do motor',
      'Suporte para telemóvel', 'Alarme',
    ],
  },
  {
    name: 'Avventura 900',
    slug: 'avventura-900',
    category: 'Trail',
    description: 'Trail versátil para viagens longas, com e sem asfalto.',
    versions: [
      { name: 'Base', description: 'Jantes de liga leve e modos de condução para estrada.', basePrice: eur(12490), engineCc: 888, powerHp: 95 },
      { name: 'Explorer', description: 'Jantes de raios, suspensão de curso longo e modo off-road.', basePrice: eur(14290), engineCc: 888, powerHp: 95 },
      { name: 'Rally', description: 'Pacote completo para aventura, com depósito de 25 L.', basePrice: eur(15790), engineCc: 888, powerHp: 100 },
    ],
    colors: [
      { name: 'Cinza Areia', hexCode: '#8a8170', extraPrice: 0 },
      { name: 'Verde Floresta', hexCode: '#35513a', extraPrice: eur(300) },
      { name: 'Laranja Deserto', hexCode: '#d9661f', extraPrice: eur(300) },
    ],
    accessories: [
      'Malas laterais rígidas', 'Top case 45 L', 'Saco de depósito', 'Punhos aquecidos', 'Banco de conforto',
      'Ecrã alto', 'Cruise control', 'Barras de proteção do motor', 'Proteção de cárter', 'Protetores de mãos',
      'Suporte para telemóvel', 'Sistema de navegação GPS', 'Alarme',
    ],
  },
  {
    name: 'Gran Turismo 1250',
    slug: 'gran-turismo-1250',
    category: 'Touring',
    description: 'Mota de turismo para dois, com proteção aerodinâmica e conforto de longa distância.',
    versions: [
      { name: 'Base', description: 'Cruise control e malas laterais integradas na carenagem.', basePrice: eur(19990), engineCc: 1254, powerHp: 136 },
      { name: 'Premium', description: 'Suspensão eletrónica, ecrã elétrico e bancos aquecidos.', basePrice: eur(23490), engineCc: 1254, powerHp: 136 },
    ],
    colors: [
      { name: 'Azul Noite', hexCode: '#1c2a4a', extraPrice: 0 },
      { name: 'Prata Lunar', hexCode: '#b4b8bd', extraPrice: 0 },
      { name: 'Bordeaux', hexCode: '#5e1a2b', extraPrice: eur(450) },
    ],
    accessories: [
      'Top case 45 L', 'Punhos aquecidos', 'Banco de conforto', 'Ecrã alto', 'Sistema de navegação GPS',
      'Barras de proteção do motor', 'Suporte para telemóvel', 'Alarme',
    ],
  },
  {
    name: 'Urbana 125',
    slug: 'urbana-125',
    category: 'Urbana',
    description: 'Mota de 125 cc económica e fácil de conduzir, ideal para a cidade.',
    versions: [
      { name: 'Base', description: 'ABS de série e iluminação LED.', basePrice: eur(3790), engineCc: 125, powerHp: 15 },
      { name: 'Plus', description: 'Painel com ligação ao telemóvel e chave inteligente.', basePrice: eur(4290), engineCc: 125, powerHp: 15 },
    ],
    colors: [
      { name: 'Branco Glaciar', hexCode: '#e8e8e4', extraPrice: 0 },
      { name: 'Preto Mate', hexCode: '#1f1f22', extraPrice: 0 },
      { name: 'Verde Menta', hexCode: '#7fbfa4', extraPrice: eur(120) },
    ],
    accessories: ['Top case 45 L', 'Ecrã alto', 'Protetores de mãos', 'Suporte para telemóvel', 'Alarme', 'Punhos aquecidos'],
  },
]

// Por omissão: conta demo em desenvolvimento, sem conta demo em produção
const createDemoUser = (process.env.SEED_DEMO_USER ?? (process.env.NODE_ENV === 'production' ? 'false' : 'true')) === 'true'

async function main() {
  const existing = await prisma.model.count()
  if (existing > 0 && process.env.SEED_RESET !== 'true') {
    console.log('O catálogo já existe. Para o recriar (apaga também as configurações): SEED_RESET=true npm run db:seed')
    return
  }

  await prisma.$transaction(async (tx) => {
    // Ordem inversa das dependências
    await tx.configurationAccessory.deleteMany()
    await tx.configuration.deleteMany()
    await tx.modelAccessory.deleteMany()
    await tx.accessory.deleteMany()
    await tx.color.deleteMany()
    await tx.version.deleteMany()
    await tx.model.deleteMany()

    const accessoryIds = new Map<string, number>()
    for (const a of accessories) {
      const created = await tx.accessory.create({ data: a })
      accessoryIds.set(a.name, created.id)
    }

    for (const m of models) {
      await tx.model.create({
        data: {
          name: m.name,
          slug: m.slug,
          category: m.category,
          description: m.description,
          versions: { create: m.versions },
          colors: { create: m.colors },
          accessories: {
            create: m.accessories.map((name) => {
              const id = accessoryIds.get(name)
              if (!id) throw new Error(`Acessório desconhecido no seed: ${name}`)
              return { accessoryId: id }
            }),
          },
        },
      })
    }

    // Conta de demonstração. Em produção só é criada com SEED_DEMO_USER=true.
    if (createDemoUser) {
      await tx.user.upsert({
        where: { email: 'demo@motas.pt' },
        update: {},
        create: { name: 'Utilizador Demo', email: 'demo@motas.pt', passwordHash: await bcrypt.hash('demo1234', 12) },
      })
    }
  })

  console.log(
    `Seed concluído: ${models.length} modelos, ${accessories.length} acessórios` +
      (createDemoUser ? ', conta demo@motas.pt / demo1234' : ''),
  )
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
