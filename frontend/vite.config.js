import { defineConfig } from 'vite';

export default defineConfig({
    // Required to correctly path static assets on GitHub pages
    base: '/Geo-Spatial-LLM/',
    server: {
        port: 5173,
        hmr: {
            overlay: false
        }
    },
    // Ensure the public directory is explicitly served
    publicDir: 'Public',
    build: {
        outDir: 'dist',
        emptyOutDir: true,
    }
});
