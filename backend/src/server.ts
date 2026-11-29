import { app } from './app.js'
import { env } from './lib/env.js'
import { prisma } from './lib/prisma.js'

const server = app.listen(env.PORT, () => {
  console.log(`API a correr em http://localhost:${env.PORT} (${env.NODE_ENV})`)
})

// Encerramento limpo: o Docker envia SIGTERM ao parar o contentor.
// Deixamos terminar os pedidos em curso e fechamos a ligação à base de dados.
function shutdown(signal: string) {
  console.log(`${signal} recebido, a terminar…`)
  server.close(async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
  // Se algo ficar pendurado, sai à força ao fim de 10 s
  setTimeout(() => process.exit(1), 10_000).unref()
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))

// Erros que escaparam a todos os try/catch: registar em vez de deixar o processo morrer em silêncio
process.on('unhandledRejection', (reason) => {
  console.error('Promise rejeitada sem tratamento:', reason)
})
