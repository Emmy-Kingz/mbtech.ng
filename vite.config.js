import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'logo.png'],
      manifest: {
        name: 'MBTECH NG',
        short_name: 'MBTECH',
        description: 'Tech academy, gadgets store and talent network.',
        theme_color: '#0056b3',
        background_color: '#f8fafc',
        display: 'standalone',
        display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
        orientation: 'portrait-primary',
        start_url: '/',
        icons: [
          { src: '/logo.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/logo.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Never cache admin/CRM shells or Firestore traffic.
        navigateFallbackDenylist: [/^\/admin/, /^\/crm/],
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        globIgnores: ['**/admin*', '**/crm*', 'product-img/**'],
        runtimeCaching: [
          {
            urlPattern: /\/product-img\/.*\.(png|jpg|webp)$/,
            handler: 'CacheFirst',
            options: { cacheName: 'product-images', expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
        ],
      },
    }),
  ],
  build: {
    target: 'es2020',
    manifest: true,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        admin: resolve(import.meta.dirname, 'admin.html'),
        crm: resolve(import.meta.dirname, 'crm.html'),
      },
      output: {
        codeSplitting: {
          groups: [
            { name: 'firebase', test: /node_modules[\\/](@firebase|firebase)[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
});
