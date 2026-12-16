import type { MinifluxUser } from '@/types'
import type { MinifluxClient } from '../client'

/**
 * Miniflux authentication & server metadata endpoints.
 *
 * @param client - Authenticated Miniflux HTTP client.
 */
export function createAuthEndpoints(client: MinifluxClient) {
  return {
    /** Fetches the authenticated user's profile (`GET /v1/me`). */
    getMe(signal?: AbortSignal): Promise<MinifluxUser> {
      return client.request<MinifluxUser>('/v1/me', { signal })
    },

    /** Fetches the Miniflux server version string (`GET /v1/version`). */
    async getVersion(signal?: AbortSignal): Promise<string> {
      const payload = await client.request<{ version: string } | string>('/v1/version', { signal })
      return typeof payload === 'string' ? payload : payload.version
    },
  }
}
