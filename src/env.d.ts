/// <reference types="vite/client" />

/**
 * Environment variables exposed by Vite for FluxBook runtime configuration.
 */
interface ImportMetaEnv {
  readonly VITE_DEFAULT_MINIFLUX_URL?: string
  readonly VITE_MINIFLUX_PROXY_TARGET?: string
  readonly VITE_ENABLE_DEMO_MODE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
