/**
 * TypeScript definitions mirroring the Miniflux REST API v1 schema (v2.3.2+).
 */

/** Entry read state values accepted and returned by Miniflux. */
export type EntryStatus = 'read' | 'unread' | 'removed'

/** Allowed sorting columns for `/v1/entries` queries. */
export type EntryOrder = 'id' | 'status' | 'published_at' | 'category_title' | 'category_id'

/** Sort order direction. */
export type SortDirection = 'asc' | 'desc'

/**
 * Authenticated Miniflux user profile returned by `GET /v1/me`.
 */
export interface MinifluxUser {
  /** Unique numeric user identifier. */
  id: number
  /** Login username. */
  username: string
  /** Whether the user has Miniflux administrator privileges. */
  is_admin: boolean
  /** Preferred UI theme configured on the server. */
  theme: string
  /** Preferred UI language code configured on the server. */
  language: string
  /** User timezone identifier. */
  timezone: string
  /** Default reading sort order configured on the server. */
  entry_sorting_direction: SortDirection
}

/**
 * Subscription category returned by `/v1/categories`.
 */
export interface MinifluxCategory {
  /** Unique numeric category identifier. */
  id: number
  /** Owning user identifier. */
  user_id: number
  /** Display name of the category. */
  title: string
  /** Whether entries in this category are hidden from global views. */
  hide_globally?: boolean
}

/**
 * Subscribed RSS/Atom/JSON feed returned by `/v1/feeds`.
 */
export interface MinifluxFeed {
  /** Unique numeric feed identifier. */
  id: number
  /** Owning user identifier. */
  user_id: number
  /** XML/JSON feed URL. */
  feed_url: string
  /** Human-readable website URL. */
  site_url: string
  /** Display title of the feed. */
  title: string
  /** ISO-8601 timestamp of the last crawl attempt. */
  checked_at: string
  /** ISO-8601 timestamp scheduled for the next crawl. */
  next_check_at: string
  /** HTTP ETag header from the last crawl. */
  etag_header: string
  /** HTTP Last-Modified header from the last crawl. */
  last_modified_header: string
  /** Last crawler error message, empty when healthy. */
  parsing_error_message: string
  /** Consecutive crawl failure count. */
  parsing_error_count: number
  /** Custom CSS selector scraper rules. */
  scraper_rules: string
  /** Content rewrite rules. */
  rewrite_rules: string
  /** Whether full-text web scraping is enabled by default for this feed. */
  crawler: boolean
  /** Regex pattern for blocking unwanted entries. */
  blocklist_rules: string
  /** Regex pattern for keeping only matching entries. */
  keeplist_rules: string
  /** URL rewrite rules. */
  urlrewrite_rules: string
  /** Custom HTTP User-Agent string. */
  user_agent: string
  /** Custom HTTP Cookie header. */
  cookie: string
  /** HTTP Basic Auth username if feed requires authentication. */
  username: string
  /** HTTP Basic Auth password if feed requires authentication. */
  password: string
  /** Whether background polling is disabled for this feed. */
  disabled: boolean
  /** Whether inline audio/video enclosure player is suppressed. */
  no_media_player: boolean
  /** Whether HTTP caching headers are ignored on refresh. */
  ignore_http_cache: boolean
  /** Whether TLS certificate errors are ignored when fetching. */
  allow_self_signed_certificates: boolean
  /** Whether requests route through the Miniflux server proxy. */
  fetch_via_proxy: boolean
  /** Whether entries are excluded from global unread/all feeds. */
  hide_globally: boolean
  /** Apprise notification URLs. */
  apprise_service_urls: string
  /** Whether HTTP/2 is disabled for this feed. */
  disable_http2: boolean
  /** Category object the feed belongs to. */
  category: MinifluxCategory
  /** Optional embedded favicon metadata. */
  icon?: {
    feed_id: number
    icon_id: number
  }
}

/**
 * Base64-encoded feed favicon returned by `GET /v1/feeds/{id}/icon`.
 */
export interface MinifluxFeedIcon {
  /** Icon record ID. */
  id: number
  /** MIME type such as `image/png` or `image/x-icon`. */
  mime_type: string
  /** Data URI or `<mime>;base64,<payload>` string returned by Miniflux. */
  data: string
}

/**
 * Media attachment (podcast audio, video, or image) linked to an entry.
 */
export interface MinifluxEnclosure {
  /** Unique numeric enclosure identifier. */
  id: number
  /** Owning user identifier. */
  user_id: number
  /** Parent entry identifier. */
  entry_id: number
  /** Direct media URL. */
  url: string
  /** Media MIME type (e.g. `audio/mpeg`, `image/jpeg`). */
  mime_type: string
  /** Byte length of the enclosure when reported by the feed. */
  size: number
  /** Playback progress in seconds (Miniflux >= 2.1). */
  media_progression: number
}

/**
 * Individual feed article / entry returned by `/v1/entries`.
 */
export interface MinifluxEntry {
  /** Unique numeric entry identifier. */
  id: number
  /** Owning user identifier. */
  user_id: number
  /** Parent feed identifier. */
  feed_id: number
  /** Current read status (`read`, `unread`, `removed`). */
  status: EntryStatus
  /** Content/GUID hash computed by Miniflux. */
  hash: string
  /** Entry title. */
  title: string
  /** Canonical article URL. */
  url: string
  /** Comments page URL when provided by the feed. */
  comments_url: string
  /** ISO-8601 publish timestamp. */
  published_at: string
  /** ISO-8601 creation timestamp in Miniflux. */
  created_at: string
  /** ISO-8601 last modification timestamp. */
  changed_at: string
  /** Raw HTML article body provided by the feed or crawler. */
  content: string
  /** Author display name. */
  author: string
  /** Public share token when shared. */
  share_code: string
  /** Whether the entry is bookmarked/starred. */
  starred: boolean
  /** Server-estimated reading time in minutes. */
  reading_time: number
  /** Attached media enclosures, or `null` when none exist. */
  enclosures: MinifluxEnclosure[] | null
  /** Associated entry tags. */
  tags: string[]
  /** Embedded feed summary returned on `/v1/entries` list queries. */
  feed?: MinifluxFeed
}

/**
 * Paginated entries response returned by `/v1/entries`.
 */
export interface EntriesResponse {
  /** Total entries matching the active query. */
  total: number
  /** Page slice of entry objects. */
  entries: MinifluxEntry[]
}

/**
 * Unread and read counts grouped by feed ID from `GET /v1/feeds/counters`.
 */
export interface FeedCounters {
  /** Map of `feedId` -> read count. */
  reads: Record<number, number>
  /** Map of `feedId` -> unread count. */
  unreads: Record<number, number>
}

/**
 * Discovered feed candidate returned by `POST /v1/discover`.
 */
export interface FeedDiscoverResult {
  /** Feed URL candidate. */
  url: string
  /** Discovered feed title. */
  title: string
  /** Feed format (`rss`, `atom`, `json`). */
  type: string
}

/**
 * Query parameters accepted by Miniflux `/v1/entries` endpoints.
 */
export interface EntryQueryParams {
  status?: EntryStatus
  offset?: number
  limit?: number
  order?: EntryOrder
  direction?: SortDirection
  published_after?: number
  published_before?: number
  starred?: boolean
  search?: string
  category_id?: number
  feed_id?: number
}

/**
 * Request payload for creating a subscription via `POST /v1/feeds`.
 */
export interface CreateFeedPayload {
  feed_url: string
  category_id: number
  crawler?: boolean
  username?: string
  password?: string
  user_agent?: string
  fetch_via_proxy?: boolean
  disabled?: boolean
}

/**
 * Partial update payload for `PUT /v1/feeds/{id}`.
 */
export interface UpdateFeedPayload {
  feed_url?: string
  site_url?: string
  title?: string
  category_id?: number
  crawler?: boolean
  scraper_rules?: string
  rewrite_rules?: string
  blocklist_rules?: string
  keeplist_rules?: string
  urlrewrite_rules?: string
  ignore_http_cache?: boolean
  disabled?: boolean
  hide_globally?: boolean
  fetch_via_proxy?: boolean
}
