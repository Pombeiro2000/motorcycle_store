import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Testes unitários (sem base de dados). Os de integração têm config própria.
    include: ['tests/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://test:test@localhost:5999/test',
      JWT_SECRET: 'test-secret-test-secret-test-secret',
    },
  },
})
