import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react({ babel: { plugins: [['babel-plugin-react-compiler']] } }),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Al-Quran — Read, listen & share',
        short_name: 'Al-Quran',
        description: 'Read the Quran with Bangla and English translation, follow-along recitation and ayah cards. Works offline.',
        theme_color: '#b3261e',
        background_color: '#f3ecdf',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // empty app shell written by scripts/prerender.mjs; every page opens from it when offline
        navigateFallback: '/app',
        additionalManifestEntries: [{ url: '/app', revision: String(Date.now()) }],
        navigateFallbackDenylist: [/^\/sitemap/, /^\/robots/, /^\/data\//],
        globPatterns: ['**/*.{js,css,svg,png,webmanifest}', '**/*{indopak,amiri,manrope,cormorant,hind-siliguri-bengali,noto-serif-bengali-bengali}*.woff2'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          // Quran text and downloaded recitation are saved by the app itself (src/lib/quran.ts, src/lib/offline.ts)
          { urlPattern: /^https:\/\/api\.alquran\.cloud\/v1\/search\//, handler: 'NetworkFirst', options: { cacheName: 'search', expiration: { maxEntries: 60 } } },
          { urlPattern: /\/assets\/.*\.woff2$/, handler: 'CacheFirst', options: { cacheName: 'fonts', expiration: { maxEntries: 60 } } },
        ],
      },
    }),
  ],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  server: { host: true, port: 5175 },
})
