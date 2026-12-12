import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/chat': 'http://localhost:3001',
'/api/ola': 'http://localhost:3001',
'/api': 'http://localhost:3000',
    },
  },
});