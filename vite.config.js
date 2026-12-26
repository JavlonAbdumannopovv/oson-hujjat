import { defineConfig } from 'vite';
import { resolve } from 'path';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'fonts/*.ttf'],
      manifest: {
        name: 'OsonHujjat — Obyektivka, Resume, Tarjimai hol va Arizalar',
        short_name: 'OsonHujjat',
        description: 'Obyektivka, Resume, Tarjimai hol va Arizalarni tez, bepul va maxfiy tayyorlash platformasi',
        theme_color: '#09090b',
        background_color: '#09090b',
        display: 'standalone',
        lang: 'uz',
        icons: [
          {
            src: 'favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,ttf,woff2}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024
      }
    })
  ],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        progress: resolve(__dirname, 'progress.html')
      }
    }
  }
});
