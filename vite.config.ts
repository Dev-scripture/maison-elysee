import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
    watch: {
      ignored: [
        '**/.qa/**',
        '**/.tmp/**',
        '**/.candidates/**',
        '**/.npm-cache/**',
        '**/.npm-logs/**',
        '**/data/**',
        '**/server/**',
        '**/scripts/**',
        '**/*.tmpdir/**',
        '**/*.tmp',
      ],
    },
    proxy: {
      '/api': {
        target: 'http://localhost:4010',
        changeOrigin: false,
      },
      '/uploads': {
        target: 'http://localhost:4010',
        changeOrigin: false,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    assetsInlineLimit: 2048,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          motion: ['gsap'],
        },
      },
    },
  },
})
