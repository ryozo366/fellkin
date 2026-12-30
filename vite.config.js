import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  server: { port: 5173, strictPort: true, hmr: false, watch: { ignored: ['**/compare/**', '**/refs/**', '**/blender/**', '**/docs/**'] } },
  build: { target: 'es2022', chunkSizeWarningLimit: 3000, assetsInlineLimit: 0 },
});
