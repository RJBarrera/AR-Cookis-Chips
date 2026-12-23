import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    includeAssets: ['logo-instagram.png'],
    manifest: {
      name: 'AR cookies chip', short_name: 'AR Cookies',
      description: 'Del horno al corazón. Pedidos y administración.',
      theme_color: '#f7ecf4', background_color: '#fffaf7',
      display: 'standalone', start_url: '/', scope: '/',
      icons: [
        { src: '/logo-instagram.png', sizes: '192x192', type: 'image/png' },
        { src: '/logo-instagram.png', sizes: '512x512', type: 'image/png' },
        { src: '/logo-instagram.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
      ]
    },
    workbox: { navigateFallback: '/index.html', navigateFallbackDenylist: [/^\/api\//],
      globPatterns: ['**/*.{js,css,html,png,svg,ico}'] }
  })],
  server: { port: 5173, proxy: { '/api': 'http://127.0.0.1:8000' } }
});
