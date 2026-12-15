// Builds the offline runtime as one self-contained, minified script. The app embeds it (via ?raw)
// into the downloadable worksheet HTML, so the file needs no network at all.
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    lib: {
      entry: resolve(import.meta.dirname, 'src/offline/runtime.ts'),
      name: 'ClearEqOffline',
      formats: ['iife'],
      fileName: () => 'runtime.js',
    },
    outDir: 'src/offline/dist',
    emptyOutDir: true,
    minify: true,
    copyPublicDir: false,
  },
})
