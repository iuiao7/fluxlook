import type { MinifluxClient } from '../client'

/**
 * Miniflux third-party integration endpoints (Pinboard, Instapaper, Wallabag, etc.).
 *
 * @param client - Authenticated Miniflux HTTP client.
 */
export function createIntegrationEndpoints(client: MinifluxClient) {
  return {
    /** Saves an entry to configured third-party integrations (`POST /v1/entries/{id}/save`). */
    saveEntry(entryId: number): Promise<void> {
      return client.request<void>(`/v1/entries/${entryId}/save`, {
        method: 'POST',
        responseType: 'void',
      })
    },
  }
}
