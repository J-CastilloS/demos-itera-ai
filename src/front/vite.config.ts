import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173, // Use Vite's default port
    host: '0.0.0.0'
    // Proxy removed - app connects directly to AWS Lambda via VITE_API_URL
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  }
})