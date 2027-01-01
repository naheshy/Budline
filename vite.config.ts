import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Конфиг Vite: Mini App — статическое SPA, удобно класть на любой хостинг.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    host: true,
    port: 5173,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
