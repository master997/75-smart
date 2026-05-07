import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Make the Tailwind stylesheet non-blocking so the inline CSS skeleton
// paints immediately. The browser still starts downloading it via preload.
function nonBlockingCssPlugin() {
  return {
    name: 'non-blocking-css',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return html.replace(
          /<link rel="stylesheet" crossorigin href="(\/assets\/[^"]+\.css)">/g,
          `<link rel="preload" as="style" href="$1">` +
          `<link rel="stylesheet" href="$1" media="print" onload="this.media='all'">` +
          `<noscript><link rel="stylesheet" href="$1"></noscript>`
        )
      },
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    nonBlockingCssPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      // Inline the 130-byte registration snippet — eliminates a sync
      // script request from <head> that would otherwise block parsing.
      injectRegister: 'inline',
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2}'],
        // Take control of all clients immediately on install/activate.
        skipWaiting: true,
        clientsClaim: true,
        // Serve cached index.html for all navigation requests (SPA).
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      manifest: false,
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react-dom')) return 'react-dom'
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-is')) return 'react'
          if (id.includes('node_modules/date-fns')) return 'datefns'
        },
      },
    },
  },
})
