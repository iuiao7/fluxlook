import type {
  CreateFeedPayload,
  EntriesResponse,
  EntryQueryParams,
  EntryStatus,
  FeedCounters,
  FeedDiscoverResult,
  MinifluxCategory,
  MinifluxEntry,
  MinifluxFeed,
  MinifluxFeedIcon,
  MinifluxUser,
  UpdateFeedPayload,
} from '@/types'

/**
 * Unified reader API contract implemented by both the live Miniflux REST adapter
 * and the local Demo mock adapter.
 */
export interface ReaderApi {
  /** Fetches the authenticated user's profile (`GET /v1/me`). */
  getMe(signal?: AbortSignal): Promise<MinifluxUser>
  /** Fetches the Miniflux server version string (`GET /v1/version`). */
  getVersion(signal?: AbortSignal): Promise<string>
  /** Fetches read/unread counters keyed by feed ID (`GET /v1/feeds/counters`). */
  getCounters(signal?: AbortSignal): Promise<FeedCounters>

  /** Lists all categories (`GET /v1/categories`). */
  getCategories(signal?: AbortSignal): Promise<MinifluxCategory[]>
  /** Creates a new category (`POST /v1/categories`). */
  createCategory(title: string): Promise<MinifluxCategory>
  /** Renames or updates an existing category (`PUT /v1/categories/{id}`). */
  updateCategory(categoryId: number, title: string): Promise<MinifluxCategory>
  /** Deletes an empty category (`DELETE /v1/categories/{id}`). */
  deleteCategory(categoryId: number): Promise<void>
  /** Marks all entries in a category as read (`PUT /v1/categories/{id}/mark-all-as-read`). */
  markCategoryAsRead(categoryId: number): Promise<void>

  /** Lists all subscribed feeds (`GET /v1/feeds`). */
  getFeeds(signal?: AbortSignal): Promise<MinifluxFeed[]>
  /** Fetches a single feed by ID (`GET /v1/feeds/{id}`). */
  getFeed(feedId: number, signal?: AbortSignal): Promise<MinifluxFeed>
  /** Fetches base64 favicon data for a feed (`GET /v1/feeds/{id}/icon`). */
  getFeedIcon(feedId: number, signal?: AbortSignal): Promise<MinifluxFeedIcon | null>
  /** Subscribes to a new feed and returns its numeric ID (`POST /v1/feeds`). */
  createFeed(payload: CreateFeedPayload): Promise<number>
  /** Updates a feed's settings (`PUT /v1/feeds/{id}`). */
  updateFeed(feedId: number, payload: UpdateFeedPayload): Promise<MinifluxFeed>
  /** Unsubscribes and removes a feed (`DELETE /v1/feeds/{id}`). */
  deleteFeed(feedId: number): Promise<void>
  /** Triggers background refresh for one feed (`PUT /v1/feeds/{id}/refresh`). */
  refreshFeed(feedId: number): Promise<void>
  /** Triggers background refresh for all feeds (`PUT /v1/feeds/refresh`). */
  refreshAllFeeds(): Promise<void>
  /** Marks all entries in a feed as read (`PUT /v1/feeds/{id}/mark-all-as-read`). */
  markFeedAsRead(feedId: number): Promise<void>
  /** Discovers RSS/Atom/JSON feeds on a website URL (`POST /v1/discover`). */
  discoverFeeds(url: string): Promise<FeedDiscoverResult[]>

  /** Exports all subscriptions as an OPML XML string (`GET /v1/export`). */
  exportOpml(): Promise<string>
  /** Imports subscriptions from raw OPML XML text (`POST /v1/import`). */
  importOpml(opmlXml: string): Promise<void>

  /** Queries global entries (`GET /v1/entries`). */
  getEntries(params: EntryQueryParams, signal?: AbortSignal): Promise<EntriesResponse>
  /** Queries entries belonging to one feed (`GET /v1/feeds/{id}/entries`). */
  getFeedEntries(feedId: number, params: EntryQueryParams, signal?: AbortSignal): Promise<EntriesResponse>
  /** Queries entries belonging to one category (`GET /v1/categories/{id}/entries`). */
  getCategoryEntries(
    categoryId: number,
    params: EntryQueryParams,
    signal?: AbortSignal,
  ): Promise<EntriesResponse>
  /** Fetches a single entry (`GET /v1/entries/{id}`). */
  getEntry(entryId: number, signal?: AbortSignal): Promise<MinifluxEntry>
  /** Updates read status for one or more entry IDs (`PUT /v1/entries`). */
  updateEntriesStatus(entryIds: number[], status: EntryStatus): Promise<void>
  /** Toggles bookmark/star state for an entry (`PUT /v1/entries/{id}/bookmark`). */
  toggleBookmark(entryId: number): Promise<void>
  /** Fetches extracted full article HTML (`GET /v1/entries/{id}/fetch-content`). */
  fetchEntryContent(entryId: number): Promise<string>
  /** Sends an entry to configured third-party Miniflux integrations (`POST /v1/entries/{id}/save`). */
  saveEntry(entryId: number): Promise<void>
  /** Marks all entries for the current user as read (`PUT /v1/users/{id}/mark-all-as-read`). */
  markUserAllAsRead(userId: number): Promise<void>
}
