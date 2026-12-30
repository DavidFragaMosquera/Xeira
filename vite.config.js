import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// La calculadora de plegado pide el cálculo a su propio servidor (en Vercel lo hace vercel.json)
const proxy = { '/api/calcular': { target: 'https://calculadora-plegado.vercel.app', changeOrigin: true } }

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
})
