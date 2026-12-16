import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'

const currentDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, currentDir, '')
  const proxyTarget = env.VITE_MINIFLUX_PROXY_TARGET || 'http://localhost:8080'

  return {
    plugins: [vue(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(currentDir, './src'),
      },
    },
    server: {
      proxy: {
        '/miniflux': {
          target: proxyTarget,
          changeOrigin: true,
          rewrite: (reqPath) => reqPath.replace(/^\/miniflux/, ''),
        },
      },
    },
  }
})
