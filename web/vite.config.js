import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // accessible depuis la tablette sur le même wifi
    proxy: { '/api': process.env.API_URL || 'http://127.0.0.1:8000' },
  },
})
