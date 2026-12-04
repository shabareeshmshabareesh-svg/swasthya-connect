import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function precacheManifestPlugin() {
  return {
    name: 'precache-manifest',
    writeBundle(options) {
      const outDir = options.dir || 'dist'
      const assetsDir = path.join(outDir, 'assets')
      if (!fs.existsSync(assetsDir)) return
      const files = fs.readdirSync(assetsDir).map((f) => `/assets/${f}`)
      fs.writeFileSync(path.join(outDir, 'precache-manifest.json'), JSON.stringify(files, null, 2))
    },
  }
}

export default defineConfig({
  plugins: [react(), precacheManifestPlugin()],
})
