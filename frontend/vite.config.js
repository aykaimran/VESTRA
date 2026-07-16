/**
 * @file Vite build and dev-server config.
 *
 * Tailwind v4 is configured through this plugin plus the @theme block in
 * src/index.css — there is no tailwind.config.js.
 *
 * The dev server runs on Vite's default port 5173, which the backend's
 * CLIENT_ORIGIN must allow through CORS.
 *
 * @see https://vite.dev/config/
 */

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
