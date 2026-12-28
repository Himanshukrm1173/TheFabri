import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { helpPages, publicOrigin } from '../backend/src/publicSite.js'

const origin = publicOrigin()
const robots = readFileSync(new URL('./public/robots.txt', import.meta.url), 'utf8').trimEnd()
const crawlFiles = {
  'robots.txt': `${robots}\n\nSitemap: ${origin}/sitemap.xml\n`,
  'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${origin}/</loc></url>
  <url><loc>${origin}/gifts/</loc></url>
${helpPages.map(path => '  <url><loc>'+origin+path+'</loc></url>').join('\n')}
</urlset>
`,
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), {
    // Generate variants once. Static hosts can still use the original files.
    name: 'compressed-static-assets',
    enforce: 'post',
    // Invalidate immutable JS that was served without Vite's preload map.
    augmentChunkHash: () => 'finalized-assets-v2',
    // Vite can still rewrite dynamic imports during generateBundle. Compress
    // exactly the bytes written to disk, after those rewrites have finished.
    writeBundle({ dir }, bundle) {
      if (!dir) return
      for (const { fileName } of Object.values(bundle)) {
        if (!/\.(js|css)$/.test(fileName)) continue
        const path = join(dir, fileName)
        const data = readFileSync(path)
        if (data.length < 1024) continue
        writeFileSync(path + '.br', brotliCompressSync(data, {params:{[constants.BROTLI_PARAM_QUALITY]:5}}))
        writeFileSync(path + '.gz', gzipSync(data))
      }
    },
  }, {
    name: 'studio-sharing',
    enforce: 'post',
    transformIndexHtml: {
      order: 'pre',
      handler: html => html.replaceAll('__STUDIO_ORIGIN__', origin),
    },
    generateBundle(_, bundle) {
      const template = bundle['index.html']
      if (template?.type !== 'asset') this.error('Missing website template')
      for (const path of helpPages) {
        const name = path.startsWith('/gifts/') ? 'The Fabri Gifts' : 'The Fabri'
        const labels = { faq:'FAQ', support:'Support', terms:'Terms &amp; Conditions', privacy:'Privacy Policy' }
        const title = labels[path.split('/').at(-2) as keyof typeof labels]+' | '+name
        const source = String(template.source)
          .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'')
          .replaceAll(origin+'/"', origin+path+'"')
          .replace(/<title>.*?<\/title>/, '<title>'+title+'</title>')
          .replace(/((?:og:|twitter:)title" content=")[^"]+/g, '$1'+title)
          .replace(/(description" content=")[^"]+/g, '$1'+title+' — Get answers and contact our team.')
        this.emitFile({type:'asset',fileName:path.slice(1)+'index.html',source})
      }
      for (const [fileName, source] of Object.entries(crawlFiles)) {
        this.emitFile({ type: 'asset', fileName, source })
      }
    },
    configureServer(server) {
      // Express serves /gifts/ as a directory. Avoid Vite's home-page fallback
      // for older shared links that omit the slash.
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== '/gifts' || !['GET', 'HEAD'].includes(req.method || '')) return next()
        res.writeHead(301, { Location: req.url.replace('/gifts', '/gifts/') })
        res.end()
      })
      for (const [name, source] of Object.entries(crawlFiles)) {
        server.middlewares.use('/' + name, (_req, res) => {
          res.setHeader('Content-Type', name.endsWith('.xml') ? 'application/xml' : 'text/plain')
          res.end(source)
        })
      }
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
