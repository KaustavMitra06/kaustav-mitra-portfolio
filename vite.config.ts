import { defineConfig } from 'vite'

export default defineConfig({
  // Relative asset paths so the built site also works when served from a
  // subpath (artifact previews, GitHub Pages) and not only from a domain root.
  base: './',
  build: {
    target: 'es2020',
    cssTarget: 'chrome90',
    // No vendor chunk: there are no runtime dependencies. That is the point.
    rollupOptions: { output: { manualChunks: undefined } },
  },
})
