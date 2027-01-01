import path from 'node:path'

import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { alias: { '@': path.resolve(import.meta.dirname) } },
  test: {
    // All test files share one database, so they run one after another.
    fileParallelism: false,
    env: {
      DB_URI: 'mongodb://127.0.0.1:27017/roombook_test',
      NEXTAUTH_URL: 'http://localhost:4101',
      NEXTAUTH_SECRET: 'test-secret-that-is-long-enough-for-tests',
    },
  },
})
