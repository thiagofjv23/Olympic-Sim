import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';

// No GitHub Pages o site é servido em https://<user>.github.io/Olympic-Sim/, então o
// build precisa referenciar os assets sob esse subcaminho. Local (dev/preview/e2e)
// continua na raiz.
const base = process.env.GITHUB_PAGES === 'true' ? '/Olympic-Sim/' : '/';

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Olympics Sim',
        short_name: 'OlympicsSim',
        description: 'Sports management game de longo prazo, offline-first.',
        theme_color: '#0b1d3a',
        background_color: '#0b1d3a',
        display: 'standalone',
        // start_url/scope são derivados do `base` pelo plugin.
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
