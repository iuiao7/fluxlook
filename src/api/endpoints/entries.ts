import type { EntriesResponse, EntryQueryParams, EntryStatus, MinifluxEntry } from '@/types'
import { buildQueryString, type MinifluxClient } from '../client'

function buildEntriesQuery(params: EntryQueryParams): string {
  return buildQueryString({
    status: params.status,
    offset: params.offset,
    limit: params.limit,
    order: params.order ?? 'published_at',
    direction: params.direction ?? 'desc',
    published_after: params.published_after,
    published_before: params.published_before,
    starred: params.starred,
    search: params.search,
    category_id: params.category_id,
    feed_id: params.feed_id,
  })
}

/**
 * Miniflux entry querying, read-state mutation, bookmarking, and full-text scraping endpoints.
 *
 * @param client - Authenticated Miniflux HTTP client.
 */
export function createEntryEndpoints(client: MinifluxClient) {
  return {
    /** Queries global entries (`GET /v1/entries`). */
    getEntries(params: EntryQueryParams, signal?: AbortSignal): Promise<EntriesResponse> {
      return client.request<EntriesResponse>(`/v1/entries${buildEntriesQuery(params)}`, { signal })
    },

    /** Queries entries for a specific feed (`GET /v1/feeds/{id}/entries`). */
    getFeedEntries(
      feedId: number,
      params: EntryQueryParams,
      signal?: AbortSignal,
    ): Promise<EntriesResponse> {
      return client.request<EntriesResponse>(
        `/v1/feeds/${feedId}/entries${buildEntriesQuery(params)}`,
        { signal },
      )
    },

    /** Queries entries for a specific category (`GET /v1/categories/{id}/entries`). */
    getCategoryEntries(
      categoryId: number,
      params: EntryQueryParams,
      signal?: AbortSignal,
    ): Promise<EntriesResponse> {
      return client.request<EntriesResponse>(
        `/v1/categories/${categoryId}/entries${buildEntriesQuery(params)}`,
        { signal },
      )
    },

    /** Fetches a single entry (`GET /v1/entries/{id}`). */
    getEntry(entryId: number, signal?: AbortSignal): Promise<MinifluxEntry> {
      return client.request<MinifluxEntry>(`/v1/entries/${entryId}`, { signal })
    },

    /** Batch-updates entry status (`PUT /v1/entries`). */
    updateEntriesStatus(entryIds: number[], status: EntryStatus): Promise<void> {
      return client.request<void>('/v1/entries', {
        method: 'PUT',
        body: { entry_ids: entryIds, status },
        responseType: 'void',
      })
    },

    /** Toggles bookmark status on an entry (`PUT /v1/entries/{id}/bookmark`). */
    toggleBookmark(entryId: number): Promise<void> {
      return client.request<void>(`/v1/entries/${entryId}/bookmark`, {
        method: 'PUT',
        responseType: 'void',
      })
    },

    /** Scrapes full original article content (`GET /v1/entries/{id}/fetch-content`). */
    async fetchEntryContent(entryId: number): Promise<string> {
      const response = await client.request<{ content: string }>(
        `/v1/entries/${entryId}/fetch-content`,
      )
      return response.content
    },

    /** Marks all entries belonging to a user as read (`PUT /v1/users/{id}/mark-all-as-read`). */
    markUserAllAsRead(userId: number): Promise<void> {
      return client.request<void>(`/v1/users/${userId}/mark-all-as-read`, {
        method: 'PUT',
        responseType: 'void',
      })
    },
  }
}
