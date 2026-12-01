import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    target: 'es2020',
    cssTarget: 'chrome90',
    // No vendor chunk: there are no runtime dependencies. That is the point.
    rollupOptions: { output: { manualChunks: undefined } },
  },
})
