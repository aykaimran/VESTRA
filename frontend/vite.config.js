/**
 * Vite build and dev-server config.
 * Tailwind v4 is configured through this plugin plus the @theme block in
 * src/index.css — there is no tailwind.config.js.
 */

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
