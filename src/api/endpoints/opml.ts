import type { MinifluxClient } from '../client'

/**
 * Miniflux OPML import/export endpoints.
 *
 * @param client - Authenticated Miniflux HTTP client.
 */
export function createOpmlEndpoints(client: MinifluxClient) {
  return {
    /** Exports all subscriptions as an OPML XML document (`GET /v1/export`). */
    exportOpml(): Promise<string> {
      return client.request<string>('/v1/export', { responseType: 'text' })
    },

    /** Imports feeds from an OPML XML string (`POST /v1/import`). */
    importOpml(opmlXml: string): Promise<void> {
      return client.request<void>('/v1/import', {
        method: 'POST',
        rawBody: opmlXml,
        contentType: 'application/xml',
        responseType: 'void',
      })
    },
  }
}
