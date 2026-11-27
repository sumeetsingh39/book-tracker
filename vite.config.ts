import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Fonts the first screen renders with: Besley (titles) and Atkinson (interface).
// Libron only sets prose further down, so it is left to load on demand.
const PRELOAD_FONTS = ['Besley.woff2', 'AtkinsonHyperlegibleNext.woff2']

// Preload those fonts so they are fetched with the HTML instead of only after
// the CSS is parsed. Vite gives them hashed names, hence a plugin rather than
// links written in index.html.
function preloadFonts(): Plugin {
  let base = '/'
  return {
    name: 'preload-fonts',
    apply: 'build',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        return Object.values(ctx.bundle ?? {})
          .filter((f) => f.type === 'asset' && PRELOAD_FONTS.some((name) => f.originalFileNames.some((o) => o.endsWith(name))))
          .map((f) => ({
            tag: 'link',
            // crossorigin is required even on the same origin, or the preload is not reused
            attrs: { rel: 'preload', href: `${base}${f.fileName}`, as: 'font', type: 'font/woff2', crossorigin: '' },
            injectTo: 'head',
          }))
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), preloadFonts()],
  base: '/book-tracker/',
  build: {
    rolldownOptions: {
      output: {
        // Libraries change far less often than the app, so they get their own
        // files: after a deploy, returning visitors re-download only the app.
        advancedChunks: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ },
          ],
        },
      },
    },
  },
})
