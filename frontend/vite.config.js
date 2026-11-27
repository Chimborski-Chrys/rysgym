import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // CSP has no font-src (falls back to 'self'): never inline fonts as data: URIs.
  build: { assetsInlineLimit: file => (file.endsWith('.woff2') ? false : undefined) },
  server: {
    port: 5173
  }
})
