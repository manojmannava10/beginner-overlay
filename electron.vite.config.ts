import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

const alias = { '@shared': resolve('src/shared') }

export default defineConfig({
  main: { resolve: { alias } },
  // The preload runs sandboxed, so it may only `require('electron')`.
  // Everything else it uses (our shared constants) is bundled in.
  preload: { resolve: { alias } },
  renderer: { resolve: { alias }, plugins: [react()] }
})
