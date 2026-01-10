import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3387,
    host: true
  },
  build: {
    minify: 'esbuild',
  },
  esbuild: {
    keepNames: true,
  },
  resolve: {
    alias: {
      '@': '/src'
    }
  }
})