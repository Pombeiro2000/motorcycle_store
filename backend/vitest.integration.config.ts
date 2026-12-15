import { defineConfig } from 'vitest/config'

// Testes de integração: correm contra um PostgreSQL real (base de dados SÓ para testes, é apagada!).
// Uso: TEST_DATABASE_URL=postgresql://... npm run test:integration
const url = process.env.TEST_DATABASE_URL
if (!url) throw new Error('Defina TEST_DATABASE_URL com uma base de dados só para testes (é apagada a cada execução).')

export default defineConfig({
  test: {
    include: ['tests/integration/**/*.test.ts'],
    fileParallelism: false, // os ficheiros partilham a mesma base de dados
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: url,
      JWT_SECRET: 'test-secret-test-secret-test-secret',
    },
  },
})
