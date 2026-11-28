import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'

// Every browser and WebView this app targets (Chrome/Android WebView, Safari/WKWebView) reads
// woff2, so shipping the .eot/.ttf/.woff copies of the icon font only adds ~3 MB to the build.
const mdiWoff2Only = () => ({
  name: 'mdi-woff2-only',
  enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('materialdesignicons.css')) return null
    return code.replace(
      /src: url\("\.\.\/fonts\/materialdesignicons-webfont\.eot[^;]*;\s*src:[^;]*;/,
      'src: url("../fonts/materialdesignicons-webfont.woff2?v=7.4.47") format("woff2");'
    )
  },
})

export default defineConfig(({ mode }) => ({
  plugins: [
    mdiWoff2Only(),
    vue(),
    vuetify({ autoImport: true }),
    VitePWA({
      // A Capacitor build already ships as a self-contained native bundle: there's no
      // "install as PWA" benefit, and a service worker persists in the WKWebView's storage
      // across app updates, silently serving a stale precached bundle after the native
      // binary is updated. Only the web build should register one.
      disable: mode === 'capacitor',
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico'],
      manifest: {
        name: 'Knexura Flow',
        short_name: 'Knexura Flow',
        description: 'Gestión de finanzas personales',
        theme_color: '#071D29',
        background_color: '#071D29',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        // "Compartir → Knexura Flow" desde un SMS o aviso: entra a la bandeja Por confirmar.
        share_target: { action: '/share-target', method: 'GET', params: { title: 'title', text: 'text' } },
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Web Push handlers (public/push-sw.js) run inside the generated service worker.
        importScripts: ['push-sw.js'],
        globPatterns: ['**/*.{js,css,html,ico,png,webp,svg,woff,woff2,ttf,eot}'],
        // Páginas estáticas públicas (landing/SEO): el service worker no debe reemplazarlas por la app.
        navigateFallbackDenylist: [/^\/api\//, /^\/app-finanzas-personales/, /^\/presupuesto-50-30-20/, /^\/privacy\.html/],
        // Not precached: ~1 MB that only users who turn the wake word on ever need, and the
        // large install icons (~0.9 MB of PNG) that the browser reads from the manifest, not the
        // app. pwa-192x192/64x64 stay: the favicon and push notifications (push-sw.js) use them.
        globIgnores: [
          '**/wakeword-*.js',
          '**/pwa-512x512.png',
          '**/maskable-icon-*.png',
          '**/apple-touch-icon-*.png',
          '**/knexura-flow-icon.png',
        ],
        runtimeCaching: [
          {
            urlPattern: /^\/api\/.*/i,
            // Financial and authentication responses must never persist in Cache Storage.
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/chart.js') || id.includes('node_modules/vue-chartjs')) return 'charts'
          // Vuetify is not forced into one chunk: each component (and its CSS) travels with the
          // views that use it, so the login screen does not download the data tables or dialogs.
          // Wake-word engine (WebAssembly inlined): its own chunk, loaded only when the feature is on.
          if (id.includes('node_modules/@picovoice')) return 'wakeword'
          if (id.includes('node_modules/vue-i18n') || id.includes('node_modules/@intlify')) return 'i18n'
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
}))
