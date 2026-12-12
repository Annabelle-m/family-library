import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

// Deuxième serveur en https pour la tablette : sans lui, pas de caméra dans la page
const https = Boolean(process.env.HTTPS)

export default defineConfig({
  plugins: [react(), https && basicSsl()],
  cacheDir: https ? 'node_modules/.vite-https' : 'node_modules/.vite',
  server: {
    host: true, // accessible depuis la tablette sur le même wifi
    proxy: { '/api': process.env.API_URL || 'http://127.0.0.1:8000' },
  },
})
