import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

export default defineConfig({
  // https : sans lui la tablette refuse d'ouvrir la caméra
  plugins: [react(), basicSsl()],
  server: {
    host: true,
    proxy: { '/api': process.env.API_URL || 'http://127.0.0.1:8000' },
  },
})
