/// <reference types="vitest/config" />
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Two pages: the app, and the day-1 assistive-technology spike (PRD M0).
  input: {
    main: resolve(import.meta.dirname, 'index.html'),
    spike: resolve(import.meta.dirname, 'spike.html'),
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
})
