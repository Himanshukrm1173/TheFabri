import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), {
    name: 'studio-sharing',
    transformIndexHtml(html, ctx) {
      const origin = process.env.STUDIO_PUBLIC_ORIGIN || process.env.RENDER_EXTERNAL_URL
      if (!origin) return html
      const site = new URL(origin)
      if (site.protocol !== 'https:' || site.href !== site.origin + '/') throw new Error('Set STUDIO_PUBLIC_ORIGIN to an HTTPS origin')
      const page = new URL(ctx.path === '/gifts/index.html' ? '/gifts/' : '/', site)
      return html.replaceAll('"/studio/cinema.jpg"', '"' + site.origin + '/studio/cinema.jpg"')
        .replace('"logo": "/assets/mark.svg"', '"logo": "' + site.origin + '/assets/mark.svg"')
        .replace('</head>', '<link rel="canonical" href="' + page.href + '"><meta property="og:url" content="' + page.href + '"></head>')
    },
  }],
  build: {
    rollupOptions: {
      input: ['index.html', 'gifts/index.html'],
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/build/three.core.js')) return 'three-core'
          if (id.includes('/node_modules/three/')) return 'three-renderer'
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'vendor-react'
          if (/\/node_modules\/(framer-motion|motion-dom|motion-utils)\//.test(id)) return 'vendor-motion'
        },
      },
    },
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: process.env.STUDIO_BACKEND || 'http://127.0.0.1:5050',
        changeOrigin: true,
      }
    }
  }
})
