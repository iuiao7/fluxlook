import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import type {
  EntryQueryParams,
  EntryStatus,
  MinifluxEntry,
  ScopeTarget,
  StreamFilters,
} from '@/types'
import { getPublishedAfterTimestamp } from '@/utils/date'
import { deduplicateEntries } from '@/utils/deduplicate'
import { useAuthStore } from './auth'
import { usePreferencesStore } from './preferences'
import { useSubscriptionsStore } from './subscriptions'

const PAGE_LIMIT = 50

/**
 * Pinia store managing the active entry stream, pagination, filtering, deduplication,
 * active reader selection, optimistic read/bookmark mutations, and full-text fetching.
 */
export const useEntriesStore = defineStore('entries', () => {
  const authStore = useAuthStore()
  const subscriptionsStore = useSubscriptionsStore()
  const preferencesStore = usePreferencesStore()

  const rawItems = ref<MinifluxEntry[]>([])
  const total = ref(0)
  const activeScope = ref<ScopeTarget>({ type: 'unread' })
  const activeEntryId = ref<number | null>(null)
  const isLoading = ref(false)
  const isFetchingFullText = ref(false)
  const lastError = ref<string | null>(null)

  /** Cache of fetched full-text HTML keyed by entry ID, plus per-entry view toggle. */
  const fullContentCache = reactive<Record<number, string>>({})
  const showingFullContent = reactive<Record<number, boolean>>({})

  const filters = reactive<StreamFilters>({
    status: 'unread',
    search: '',
    direction: preferencesStore.reading.direction,
    dateRange: 'all',
  })

  let activeAbortController: AbortController | null = null

  /** Filtered and client-deduplicated entries shown in EntryStream. */
  const items = computed<MinifluxEntry[]>(() =>
    deduplicateEntries(rawItems.value, preferencesStore.reading.deduplicateMode),
  )

  /** Currently selected article in EntryReader. */
  const activeEntry = computed<MinifluxEntry | null>(
    () => rawItems.value.find((e) => e.id === activeEntryId.value) ?? null,
  )

  const hasMore = computed<boolean>(() => rawItems.value.length < total.value)

  function buildQueryParams(offset: number): EntryQueryParams {
    const params: EntryQueryParams = {
      offset,
      limit: PAGE_LIMIT,
      order: 'published_at',
      direction: filters.direction,
      published_after: getPublishedAfterTimestamp(filters.dateRange),
      search: filters.search.trim() || undefined,
    }

    if (activeScope.value.type === 'unread') {
      params.status = 'unread'
    } else if (activeScope.value.type === 'starred') {
      params.starred = true
      if (filters.status !== 'all') {
        params.status = filters.status
      }
    } else if (activeScope.value.type === 'history') {
      params.status = 'read'
    } else if (filters.status !== 'all') {
      params.status = filters.status
    }

    return params
  }

  /**
   * Switches the active navigation scope and resets default status filter where appropriate.
   */
  function setScope(scope: ScopeTarget): void {
    activeScope.value = scope
    activeEntryId.value = null

    if (scope.type === 'unread') {
      filters.status = 'unread'
    } else if (scope.type === 'history') {
      filters.status = 'read'
    } else if (scope.type === 'all' || scope.type === 'starred') {
      filters.status = 'all'
    } else {
      filters.status = 'unread'
    }
  }

  /** Updates the search query string used on subsequent `loadEntries` calls. */
  function setSearch(query: string): void {
    filters.search = query
  }

  /** Updates one or more active stream filters. */
  function setFilters(partial: Partial<StreamFilters>): void {
    Object.assign(filters, partial)
  }

  /**
   * Fetches entries from Miniflux for the active scope and filters.
   * Aborts any in-flight list request when resetting.
   *
   * @param reset - When `true`, clears existing entries and fetches from offset `0`.
   */
  async function loadEntries(reset = true): Promise<void> {
    const api = authStore.api
    if (!api) return

    if (reset) {
      activeAbortController?.abort()
      activeAbortController = new AbortController()
    }
    const signal = activeAbortController?.signal
    const offset = reset ? 0 : rawItems.value.length

    isLoading.value = true
    lastError.value = null

    try {
      const params = buildQueryParams(offset)
      let response
      if (activeScope.value.type === 'feed') {
        response = await api.getFeedEntries(activeScope.value.feedId, params, signal)
      } else if (activeScope.value.type === 'category') {
        response = await api.getCategoryEntries(activeScope.value.categoryId, params, signal)
      } else {
        response = await api.getEntries(params, signal)
      }

      total.value = response.total
      if (reset) {
        rawItems.value = response.entries
      } else {
        const existingIds = new Set(rawItems.value.map((e) => e.id))
        const appended = response.entries.filter((e) => !existingIds.has(e.id))
        rawItems.value = [...rawItems.value, ...appended]
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      lastError.value = error instanceof Error ? error.message : 'Failed to load entries'
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Selects an entry for reading and automatically marks it read if unread.
   */
  async function selectEntry(entryId: number): Promise<void> {
    activeEntryId.value = entryId
    const entry = rawItems.value.find((e) => e.id === entryId)
    if (!entry) return

    if (entry.status === 'unread') {
      await markIdsAsRead([entry.id])
    }

    if (preferencesStore.reading.defaultFetchFullText && !fullContentCache[entry.id]) {
      await fetchFullContent(entry.id)
    }
  }

  /**
   * Optimistically marks a batch of entry IDs as `'read'` and rolls back on failure.
   */
  async function markIdsAsRead(entryIds: number[]): Promise<boolean> {
    const api = authStore.api
    if (!api || entryIds.length === 0) return false

    const changedEntries = rawItems.value.filter(
      (e) => entryIds.includes(e.id) && e.status === 'unread',
    )
    if (changedEntries.length === 0) return true

    const previousCounters = new Map<number, number>()
    for (const entry of changedEntries) {
      if (!previousCounters.has(entry.feed_id)) {
        previousCounters.set(entry.feed_id, subscriptionsStore.counters.unreads[entry.feed_id] ?? 0)
      }
      entry.status = 'read'
      subscriptionsStore.adjustFeedUnread(entry.feed_id, -1)
    }

    try {
      await api.updateEntriesStatus(
        changedEntries.map((e) => e.id),
        'read',
      )
      return true
    } catch (error) {
      for (const entry of changedEntries) {
        entry.status = 'unread'
      }
      for (const [feedId, prevCount] of previousCounters) {
        subscriptionsStore.counters.unreads[feedId] = prevCount
      }
      lastError.value = error instanceof Error ? error.message : 'Failed to update read status'
      return false
    }
  }

  /**
   * Optimistically toggles read/unread status for a single entry, rolling back on API failure.
   */
  async function toggleReadStatus(entryId: number): Promise<boolean> {
    const api = authStore.api
    const entry = rawItems.value.find((e) => e.id === entryId)
    if (!api || !entry) return false

    const prevStatus: EntryStatus = entry.status
    const nextStatus: EntryStatus = prevStatus === 'unread' ? 'read' : 'unread'
    const prevUnreadCount = subscriptionsStore.counters.unreads[entry.feed_id] ?? 0

    entry.status = nextStatus
    subscriptionsStore.adjustFeedUnread(entry.feed_id, nextStatus === 'read' ? -1 : 1)

    try {
      await api.updateEntriesStatus([entryId], nextStatus)
      return true
    } catch (error) {
      entry.status = prevStatus
      subscriptionsStore.counters.unreads[entry.feed_id] = prevUnreadCount
      lastError.value = error instanceof Error ? error.message : 'Failed to toggle read status'
      return false
    }
  }

  /**
   * Optimistically toggles the starred/bookmark state of an entry, rolling back on failure.
   */
  async function toggleBookmark(entryId: number): Promise<boolean> {
    const api = authStore.api
    const entry = rawItems.value.find((e) => e.id === entryId)
    if (!api || !entry) return false

    const prevStarred = entry.starred
    entry.starred = !prevStarred

    try {
      await api.toggleBookmark(entryId)
      return true
    } catch (error) {
      entry.starred = prevStarred
      lastError.value = error instanceof Error ? error.message : 'Failed to toggle bookmark'
      return false
    }
  }

  /**
   * Fetches or toggles full scraped article content via Miniflux `/fetch-content`.
   */
  async function fetchFullContent(entryId: number, toggleIfCached = false): Promise<void> {
    if (fullContentCache[entryId]) {
      if (toggleIfCached) {
        showingFullContent[entryId] = !showingFullContent[entryId]
      } else {
        showingFullContent[entryId] = true
      }
      return
    }

    const api = authStore.api
    if (!api) return

    isFetchingFullText.value = true
    try {
      const content = await api.fetchEntryContent(entryId)
      fullContentCache[entryId] = content
      showingFullContent[entryId] = true
    } catch (error) {
      lastError.value = error instanceof Error ? error.message : 'Failed to fetch full content'
    } finally {
      isFetchingFullText.value = false
    }
  }

  /**
   * Sends an entry to configured Miniflux third-party integrations (`POST /v1/entries/{id}/save`).
   */
  async function saveToIntegration(entryId: number): Promise<boolean> {
    const api = authStore.api
    if (!api) return false
    try {
      await api.saveEntry(entryId)
      return true
    } catch (error) {
      lastError.value = error instanceof Error ? error.message : 'Failed to save entry'
      return false
    }
  }

  /** Marks all currently loaded unread entries as read locally after a scope-wide mark-all-read call. */
  function markAllLoadedAsReadLocally(): void {
    for (const entry of rawItems.value) {
      if (entry.status === 'unread') {
        entry.status = 'read'
      }
    }
  }

  return {
    rawItems,
    items,
    total,
    hasMore,
    activeScope,
    activeEntryId,
    activeEntry,
    filters,
    isLoading,
    isFetchingFullText,
    lastError,
    fullContentCache,
    showingFullContent,
    setScope,
    setSearch,
    setFilters,
    loadEntries,
    selectEntry,
    markIdsAsRead,
    toggleReadStatus,
    toggleBookmark,
    fetchFullContent,
    saveToIntegration,
    markAllLoadedAsReadLocally,
  }
})
