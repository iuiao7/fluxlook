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
import type { ReaderApi } from '../types'
import {
  createDemoEntries,
  createDemoFeeds,
  DEMO_CATEGORIES,
  DEMO_USER,
} from './fixtures'

/**
 * In-memory mock implementation of `ReaderApi` for zero-backend Demo mode and automated tests.
 */
export class MockReaderApi implements ReaderApi {
  private categories: MinifluxCategory[]
  private feeds: MinifluxFeed[]
  private entries: MinifluxEntry[]
  private nextId = 9000

  public constructor() {
    this.categories = DEMO_CATEGORIES.map((c) => ({ ...c }))
    this.feeds = createDemoFeeds()
    this.entries = createDemoEntries(this.feeds)
  }

  public async getMe(): Promise<MinifluxUser> {
    return { ...DEMO_USER }
  }

  public async getVersion(): Promise<string> {
    return '2.3.4-demo'
  }

  public async getCounters(): Promise<FeedCounters> {
    const reads: Record<number, number> = {}
    const unreads: Record<number, number> = {}

    for (const feed of this.feeds) {
      reads[feed.id] = 0
      unreads[feed.id] = 0
    }
    for (const entry of this.entries) {
      if (entry.status === 'unread') {
        unreads[entry.feed_id] = (unreads[entry.feed_id] ?? 0) + 1
      } else if (entry.status === 'read') {
        reads[entry.feed_id] = (reads[entry.feed_id] ?? 0) + 1
      }
    }

    return { reads, unreads }
  }

  public async getCategories(): Promise<MinifluxCategory[]> {
    return this.categories.map((c) => ({ ...c }))
  }

  public async createCategory(title: string): Promise<MinifluxCategory> {
    const created: MinifluxCategory = {
      id: ++this.nextId,
      user_id: DEMO_USER.id,
      title: title.trim(),
    }
    this.categories.push(created)
    return { ...created }
  }

  public async updateCategory(categoryId: number, title: string): Promise<MinifluxCategory> {
    const target = this.categories.find((c) => c.id === categoryId)
    if (!target) throw new Error(`Category ${categoryId} not found`)
    target.title = title.trim()
    return { ...target }
  }

  public async deleteCategory(categoryId: number): Promise<void> {
    if (this.feeds.some((f) => f.category.id === categoryId)) {
      throw new Error('Category still contains feeds')
    }
    this.categories = this.categories.filter((c) => c.id !== categoryId)
  }

  public async markCategoryAsRead(categoryId: number): Promise<void> {
    const feedIds = new Set(
      this.feeds.filter((f) => f.category.id === categoryId).map((f) => f.id),
    )
    for (const entry of this.entries) {
      if (feedIds.has(entry.feed_id) && entry.status === 'unread') {
        entry.status = 'read'
      }
    }
  }

  public async getFeeds(): Promise<MinifluxFeed[]> {
    return this.feeds.map((f) => ({ ...f, category: { ...f.category } }))
  }

  public async getFeed(feedId: number): Promise<MinifluxFeed> {
    const feed = this.feeds.find((f) => f.id === feedId)
    if (!feed) throw new Error(`Feed ${feedId} not found`)
    return { ...feed }
  }

  public async getFeedIcon(): Promise<MinifluxFeedIcon | null> {
    return null
  }

  public async createFeed(payload: CreateFeedPayload): Promise<number> {
    const category = this.categories.find((c) => c.id === payload.category_id) ?? this.categories[0]
    if (!category) {
      throw new Error('No categories available')
    }
    const id = ++this.nextId
    const hostname = (() => {
      try {
        return new URL(payload.feed_url).hostname
      } catch {
        return payload.feed_url
      }
    })()

    const feed: MinifluxFeed = {
      id,
      user_id: DEMO_USER.id,
      feed_url: payload.feed_url,
      site_url: payload.feed_url,
      title: hostname,
      checked_at: new Date().toISOString(),
      next_check_at: new Date(Date.now() + 3_600_000).toISOString(),
      etag_header: '',
      last_modified_header: '',
      parsing_error_message: '',
      parsing_error_count: 0,
      scraper_rules: '',
      rewrite_rules: '',
      crawler: Boolean(payload.crawler),
      blocklist_rules: '',
      keeplist_rules: '',
      urlrewrite_rules: '',
      user_agent: payload.user_agent ?? '',
      cookie: '',
      username: payload.username ?? '',
      password: payload.password ?? '',
      disabled: Boolean(payload.disabled),
      no_media_player: false,
      ignore_http_cache: false,
      allow_self_signed_certificates: false,
      fetch_via_proxy: Boolean(payload.fetch_via_proxy),
      hide_globally: false,
      apprise_service_urls: '',
      disable_http2: false,
      category,
    }
    this.feeds.push(feed)
    return id
  }

  public async updateFeed(feedId: number, payload: UpdateFeedPayload): Promise<MinifluxFeed> {
    const target = this.feeds.find((f) => f.id === feedId)
    if (!target) throw new Error(`Feed ${feedId} not found`)

    if (payload.category_id !== undefined) {
      const cat = this.categories.find((c) => c.id === payload.category_id)
      if (cat) target.category = { ...cat }
    }
    Object.assign(target, payload)
    return { ...target }
  }

  public async deleteFeed(feedId: number): Promise<void> {
    this.feeds = this.feeds.filter((f) => f.id !== feedId)
    this.entries = this.entries.filter((e) => e.feed_id !== feedId)
  }

  public async refreshFeed(feedId: number): Promise<void> {
    const target = this.feeds.find((f) => f.id === feedId)
    if (target) {
      target.parsing_error_count = 0
      target.parsing_error_message = ''
      target.checked_at = new Date().toISOString()
    }
  }

  public async refreshAllFeeds(): Promise<void> {
    for (const feed of this.feeds) {
      feed.checked_at = new Date().toISOString()
    }
  }

  public async markFeedAsRead(feedId: number): Promise<void> {
    for (const entry of this.entries) {
      if (entry.feed_id === feedId && entry.status === 'unread') {
        entry.status = 'read'
      }
    }
  }

  public async discoverFeeds(url: string): Promise<FeedDiscoverResult[]> {
    const cleaned = url.trim().replace(/\/+$/, '') || 'https://example.com'
    return [
      { url: `${cleaned}/feed.xml`, title: `${cleaned} RSS Feed`, type: 'rss' },
      { url: `${cleaned}/atom.xml`, title: `${cleaned} Atom Feed`, type: 'atom' },
    ]
  }

  public async exportOpml(): Promise<string> {
    const escapeXml = (val: string) =>
      val
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;')

    const outlines = this.feeds
      .map(
        (f) =>
          `    <outline text="${escapeXml(f.title)}" title="${escapeXml(f.title)}" type="rss" xmlUrl="${escapeXml(f.feed_url)}" htmlUrl="${escapeXml(f.site_url)}"/>`,
      )
      .join('\n')
    return `<?xml version="1.0" encoding="UTF-8"?>\n<opml version="2.0">\n  <body>\n${outlines}\n  </body>\n</opml>`
  }

  public async importOpml(): Promise<void> {
    // No-op success in demo mode
  }

  public async getEntries(params: EntryQueryParams): Promise<EntriesResponse> {
    return this.queryEntries(params)
  }

  public async getFeedEntries(feedId: number, params: EntryQueryParams): Promise<EntriesResponse> {
    return this.queryEntries({ ...params, feed_id: feedId })
  }

  public async getCategoryEntries(
    categoryId: number,
    params: EntryQueryParams,
  ): Promise<EntriesResponse> {
    return this.queryEntries({ ...params, category_id: categoryId })
  }

  private queryEntries(params: EntryQueryParams): EntriesResponse {
    let list = [...this.entries]

    if (params.status) {
      list = list.filter((e) => e.status === params.status)
    }
    if (params.starred !== undefined) {
      list = list.filter((e) => e.starred === params.starred)
    }
    if (params.feed_id !== undefined) {
      list = list.filter((e) => e.feed_id === params.feed_id)
    }
    if (params.category_id !== undefined) {
      const feedIds = new Set(
        this.feeds.filter((f) => f.category.id === params.category_id).map((f) => f.id),
      )
      list = list.filter((e) => feedIds.has(e.feed_id))
    }
    if (params.published_after !== undefined) {
      const afterMs = params.published_after * 1000
      list = list.filter((e) => new Date(e.published_at).getTime() >= afterMs)
    }
    if (params.search && params.search.trim()) {
      const term = params.search.trim().toLowerCase()
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(term) || e.content.toLowerCase().includes(term),
      )
    }

    const direction = params.direction ?? 'desc'
    list.sort((a, b) => {
      const diff = new Date(a.published_at).getTime() - new Date(b.published_at).getTime()
      return direction === 'asc' ? diff : -diff
    })

    const offset = params.offset ?? 0
    const limit = params.limit ?? 50
    return {
      total: list.length,
      entries: list.slice(offset, offset + limit).map((e) => ({ ...e })),
    }
  }

  public async getEntry(entryId: number): Promise<MinifluxEntry> {
    const entry = this.entries.find((e) => e.id === entryId)
    if (!entry) throw new Error(`Entry ${entryId} not found`)
    return { ...entry }
  }

  public async updateEntriesStatus(entryIds: number[], status: EntryStatus): Promise<void> {
    const idSet = new Set(entryIds)
    for (const entry of this.entries) {
      if (idSet.has(entry.id)) {
        entry.status = status
      }
    }
  }

  public async toggleBookmark(entryId: number): Promise<void> {
    const entry = this.entries.find((e) => e.id === entryId)
    if (entry) {
      entry.starred = !entry.starred
    }
  }

  public async fetchEntryContent(entryId: number): Promise<string> {
    const entry = await this.getEntry(entryId)
    return `<article>${entry.content}<p><em>[Demo 模式已模拟加载完整原文内容]</em></p></article>`
  }

  public async saveEntry(): Promise<void> {
    // No-op success in demo mode
  }

  public async markUserAllAsRead(): Promise<void> {
    for (const entry of this.entries) {
      if (entry.status === 'unread') {
        entry.status = 'read'
      }
    }
  }
}
