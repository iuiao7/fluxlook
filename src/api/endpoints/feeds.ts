import type {
  CreateFeedPayload,
  FeedCounters,
  FeedDiscoverResult,
  MinifluxFeed,
  MinifluxFeedIcon,
  UpdateFeedPayload,
} from '@/types'
import { ApiError, type MinifluxClient } from '../client'

/**
 * Miniflux feed subscription, discovery, and counter endpoints.
 *
 * @param client - Authenticated Miniflux HTTP client.
 */
export function createFeedEndpoints(client: MinifluxClient) {
  return {
    /** Fetches read/unread counts per feed (`GET /v1/feeds/counters`). */
    getCounters(signal?: AbortSignal): Promise<FeedCounters> {
      return client.request<FeedCounters>('/v1/feeds/counters', { signal })
    },

    /** Lists all feeds (`GET /v1/feeds`). */
    getFeeds(signal?: AbortSignal): Promise<MinifluxFeed[]> {
      return client.request<MinifluxFeed[]>('/v1/feeds', { signal })
    },

    /** Fetches details for a single feed (`GET /v1/feeds/{id}`). */
    getFeed(feedId: number, signal?: AbortSignal): Promise<MinifluxFeed> {
      return client.request<MinifluxFeed>(`/v1/feeds/${feedId}`, { signal })
    },

    /** Fetches a feed's favicon, returning `null` if the server responds 404. */
    async getFeedIcon(feedId: number, signal?: AbortSignal): Promise<MinifluxFeedIcon | null> {
      try {
        return await client.request<MinifluxFeedIcon>(`/v1/feeds/${feedId}/icon`, { signal })
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          return null
        }
        throw error
      }
    },

    /** Subscribes to a feed URL and returns the created `feed_id` (`POST /v1/feeds`). */
    async createFeed(payload: CreateFeedPayload): Promise<number> {
      const response = await client.request<{ feed_id: number }>('/v1/feeds', {
        method: 'POST',
        body: payload,
      })
      return response.feed_id
    },

    /** Updates feed properties (`PUT /v1/feeds/{id}`). */
    updateFeed(feedId: number, payload: UpdateFeedPayload): Promise<MinifluxFeed> {
      return client.request<MinifluxFeed>(`/v1/feeds/${feedId}`, {
        method: 'PUT',
        body: payload,
      })
    },

    /** Unsubscribes and deletes a feed (`DELETE /v1/feeds/{id}`). */
    deleteFeed(feedId: number): Promise<void> {
      return client.request<void>(`/v1/feeds/${feedId}`, {
        method: 'DELETE',
        responseType: 'void',
      })
    },

    /** Triggers a background refresh for one feed (`PUT /v1/feeds/{id}/refresh`). */
    refreshFeed(feedId: number): Promise<void> {
      return client.request<void>(`/v1/feeds/${feedId}/refresh`, {
        method: 'PUT',
        responseType: 'void',
      })
    },

    /** Triggers a background refresh for all feeds (`PUT /v1/feeds/refresh`). */
    refreshAllFeeds(): Promise<void> {
      return client.request<void>('/v1/feeds/refresh', {
        method: 'PUT',
        responseType: 'void',
      })
    },

    /** Marks all entries in a feed as read (`PUT /v1/feeds/{id}/mark-all-as-read`). */
    markFeedAsRead(feedId: number): Promise<void> {
      return client.request<void>(`/v1/feeds/${feedId}/mark-all-as-read`, {
        method: 'PUT',
        responseType: 'void',
      })
    },

    /** Discovers feed candidates from a website URL (`POST /v1/discover`). */
    discoverFeeds(url: string): Promise<FeedDiscoverResult[]> {
      return client.request<FeedDiscoverResult[]>('/v1/discover', {
        method: 'POST',
        body: { url },
      })
    },
  }
}
