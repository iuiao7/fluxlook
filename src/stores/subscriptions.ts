import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import type {
  CreateFeedPayload,
  FeedCounters,
  MinifluxCategory,
  MinifluxFeed,
  ScopeTarget,
  UpdateFeedPayload,
} from '@/types'
import { sortCategoriesByOrder } from '@/utils/categoryOrder'
import { replaceFeedHost } from '@/utils/rssUrl'
import { useAuthStore } from './auth'
import { usePreferencesStore } from './preferences'

/**
 * Pinia store managing categories, subscribed feeds, unread/read counters,
 * feed favicons, and batch subscription operations.
 */
export const useSubscriptionsStore = defineStore('subscriptions', () => {
  const authStore = useAuthStore()
  const preferencesStore = usePreferencesStore()

  const categories = ref<MinifluxCategory[]>([])
  const feeds = ref<MinifluxFeed[]>([])
  const counters = reactive<FeedCounters>({ reads: {}, unreads: {} })
  const icons = reactive<Record<number, string>>({})
  const isLoading = ref(false)

  /** Total unread count aggregated across all non-hidden feeds. */
  const totalUnread = computed<number>(() => {
    let sum = 0
    for (const feed of feeds.value) {
      if (!feed.hide_globally) {
        sum += counters.unreads[feed.id] ?? 0
      }
    }
    return sum
  })

  /** Feeds currently reporting one or more crawler parsing errors. */
  const erroredFeeds = computed<MinifluxFeed[]>(() =>
    feeds.value.filter((f) => f.parsing_error_count > 0),
  )

  /** Lookup map of feed ID -> `MinifluxFeed`. */
  const feedById = computed<Map<number, MinifluxFeed>>(
    () => new Map(feeds.value.map((feed) => [feed.id, feed])),
  )

  /** Lookup map of category ID -> `MinifluxCategory`. */
  const categoryById = computed<Map<number, MinifluxCategory>>(
    () => new Map(categories.value.map((cat) => [cat.id, cat])),
  )

  /** Categories sorted according to the user's locally persisted custom order. */
  const orderedCategories = computed<MinifluxCategory[]>(() =>
    sortCategoriesByOrder(categories.value, preferencesStore.categoryOrder),
  )

  /**
   * Computes total unread count for a specific category.
   */
  function getCategoryUnread(categoryId: number): number {
    let sum = 0
    for (const feed of feeds.value) {
      if (feed.category.id === categoryId) {
        sum += counters.unreads[feed.id] ?? 0
      }
    }
    return sum
  }

  /**
   * Adjusts a feed's unread counter safely, clamping at `0`, and returns the actual delta applied.
   */
  function adjustFeedUnread(feedId: number, delta: number): number {
    const current = counters.unreads[feedId] ?? 0
    const next = Math.max(0, current + delta)
    counters.unreads[feedId] = next
    return next - current
  }

  /**
   * Loads categories, feeds, and counters concurrently from the active `ReaderApi`.
   */
  async function fetchAll(): Promise<void> {
    const api = authStore.api
    if (!api) return

    isLoading.value = true
    try {
      const [nextCategories, nextFeeds, nextCounters] = await Promise.all([
        api.getCategories(),
        api.getFeeds(),
        api.getCounters(),
      ])
      categories.value = nextCategories
      feeds.value = nextFeeds
      counters.reads = { ...nextCounters.reads }
      counters.unreads = { ...nextCounters.unreads }
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Refreshes only feed unread/read counters.
   */
  async function refreshCounters(): Promise<void> {
    const api = authStore.api
    if (!api) return
    const nextCounters = await api.getCounters()
    counters.reads = { ...nextCounters.reads }
    counters.unreads = { ...nextCounters.unreads }
  }

  /**
   * Lazily fetches and caches a feed's base64 favicon data URI.
   */
  async function fetchFeedIcon(feedId: number): Promise<string | null> {
    if (icons[feedId]) return icons[feedId]
    const api = authStore.api
    if (!api) return null

    try {
      const icon = await api.getFeedIcon(feedId)
      if (!icon?.data) return null
      const raw = icon.data.trim()
      const uri = raw.startsWith('data:')
        ? raw
        : /^[^;,\s]+;base64,/i.test(raw)
          ? `data:${raw}`
          : `data:${icon.mime_type || 'image/png'};base64,${raw}`
      icons[feedId] = uri
      return uri
    } catch {
      return null
    }
  }

  /** Triggers refresh across all feeds and reloads metadata. */
  async function refreshAll(): Promise<void> {
    const api = authStore.api
    if (!api) return
    await api.refreshAllFeeds()
    await fetchAll()
  }

  /** Triggers sequential/parallel refresh for all feeds with parsing errors. */
  async function refreshErroredFeeds(): Promise<number> {
    const api = authStore.api
    if (!api) return 0
    const targets = [...erroredFeeds.value]
    await Promise.allSettled(targets.map((feed) => api.refreshFeed(feed.id)))
    await fetchAll()
    return targets.length
  }

  /**
   * Replaces the URL host across a list of feed IDs (e.g. migrating RSSHub instances).
   *
   * @returns Number of feeds successfully updated.
   */
  async function batchReplaceHost(feedIds: number[], newHost: string): Promise<number> {
    const api = authStore.api
    if (!api || !newHost.trim()) return 0

    let updatedCount = 0
    for (const feedId of feedIds) {
      const target = feedById.value.get(feedId)
      if (!target) continue
      const nextUrl = replaceFeedHost(target.feed_url, newHost)
      if (nextUrl === target.feed_url) continue
      const updated = await api.updateFeed(feedId, { feed_url: nextUrl })
      const idx = feeds.value.findIndex((f) => f.id === feedId)
      if (idx !== -1) feeds.value[idx] = updated
      updatedCount++
    }
    return updatedCount
  }

  async function createCategory(title: string): Promise<MinifluxCategory | null> {
    const api = authStore.api
    if (!api) return null
    const created = await api.createCategory(title)
    categories.value.push(created)
    return created
  }

  async function updateCategory(categoryId: number, title: string): Promise<void> {
    const api = authStore.api
    if (!api) return
    const updated = await api.updateCategory(categoryId, title)
    const idx = categories.value.findIndex((c) => c.id === categoryId)
    if (idx !== -1) categories.value[idx] = updated
    for (const feed of feeds.value) {
      if (feed.category.id === categoryId) {
        feed.category = updated
      }
    }
  }

  async function deleteCategory(categoryId: number): Promise<void> {
    const api = authStore.api
    if (!api) return
    await api.deleteCategory(categoryId)
    categories.value = categories.value.filter((c) => c.id !== categoryId)
    preferencesStore.removeCategoryFromOrder(categoryId)
  }

  async function createFeed(payload: CreateFeedPayload): Promise<number | null> {
    const api = authStore.api
    if (!api) return null
    const id = await api.createFeed(payload)
    await fetchAll()
    return id
  }

  async function updateFeed(feedId: number, payload: UpdateFeedPayload): Promise<MinifluxFeed | null> {
    const api = authStore.api
    if (!api) return null
    const updated = await api.updateFeed(feedId, payload)
    const idx = feeds.value.findIndex((f) => f.id === feedId)
    if (idx !== -1) feeds.value[idx] = updated
    return updated
  }

  async function deleteFeed(feedId: number): Promise<void> {
    const api = authStore.api
    if (!api) return
    await api.deleteFeed(feedId)
    feeds.value = feeds.value.filter((f) => f.id !== feedId)
    delete counters.unreads[feedId]
    delete counters.reads[feedId]
  }

  /**
   * Marks all entries in the active scope (`feed`, `category`, or global `all`/`unread`) as read.
   * No-ops on `starred` or `history` views to prevent accidentally wiping the entire account.
   */
  async function markScopeAsRead(scope: ScopeTarget): Promise<void> {
    const api = authStore.api
    if (!api) return
    if (scope.type === 'starred' || scope.type === 'history') return

    if (scope.type === 'feed') {
      await api.markFeedAsRead(scope.feedId)
      counters.unreads[scope.feedId] = 0
      return
    }
    if (scope.type === 'category') {
      await api.markCategoryAsRead(scope.categoryId)
      for (const feed of feeds.value) {
        if (feed.category.id === scope.categoryId) {
          counters.unreads[feed.id] = 0
        }
      }
      return
    }
    if (authStore.user) {
      await api.markUserAllAsRead(authStore.user.id)
      for (const key of Object.keys(counters.unreads)) {
        counters.unreads[Number(key)] = 0
      }
    }
  }

  /** Clears all cached subscription, counter, and icon state (e.g. on logout/account switch). */
  function resetState(): void {
    categories.value = []
    feeds.value = []
    counters.reads = {}
    counters.unreads = {}
    for (const key of Object.keys(icons)) {
      delete icons[Number(key)]
    }
    isLoading.value = false
  }

  return {
    categories,
    orderedCategories,
    feeds,
    counters,
    icons,
    isLoading,
    totalUnread,
    erroredFeeds,
    feedById,
    categoryById,
    getCategoryUnread,
    adjustFeedUnread,
    fetchAll,
    refreshCounters,
    fetchFeedIcon,
    refreshAll,
    refreshErroredFeeds,
    batchReplaceHost,
    createCategory,
    updateCategory,
    deleteCategory,
    createFeed,
    updateFeed,
    deleteFeed,
    markScopeAsRead,
    resetState,
  }
})
