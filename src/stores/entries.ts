import { computed, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { useToast } from '@/composables/useToast'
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
  const { showToast } = useToast()

  const rawItems = ref<MinifluxEntry[]>([])
  const fallbackEntry = ref<MinifluxEntry | null>(null)
  const total = ref(0)
  const activeScope = ref<ScopeTarget>({ type: 'all' })
  const activeEntryId = ref<number | null>(null)
  const isLoading = ref(false)
  const isFetchingFullText = ref(false)
  const lastError = ref<string | null>(null)
  /** Monotonic counter incremented whenever a reset list fetch starts (refresh, scope/filter change). */
  const streamResetSeq = ref(0)

  /** Tracks entries marked read locally since the last reset to prevent unread pagination offset drift. */
  const markedReadSinceReset = ref(0)

  /** Cache of fetched full-text HTML keyed by entry ID, plus per-entry view toggle. */
  const fullContentCache = reactive<Record<number, string>>({})
  const showingFullContent = reactive<Record<number, boolean>>({})

  const filters = reactive<StreamFilters>({
    status: 'all',
    search: '',
    direction: preferencesStore.reading.direction,
    dateRange: 'all',
  })

  let activeAbortController: AbortController | null = null
  let latestRequestId = 0

  /** Filtered and client-deduplicated entries shown in EntryStream. */
  const items = computed<MinifluxEntry[]>(() =>
    deduplicateEntries(rawItems.value, preferencesStore.reading.deduplicateMode),
  )

  /** Currently selected article in EntryReader (falls back to individually fetched entry when deep-linked). */
  const activeEntry = computed<MinifluxEntry | null>(
    () =>
      rawItems.value.find((e) => e.id === activeEntryId.value) ??
      (fallbackEntry.value?.id === activeEntryId.value ? fallbackEntry.value : null),
  )

  const hasMore = computed<boolean>(() => rawItems.value.length < total.value)

  function isUnreadQuery(): boolean {
    if (activeScope.value.type === 'unread') return true
    if (activeScope.value.type === 'history') return false
    return filters.status === 'unread'
  }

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
    fallbackEntry.value = null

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
   * Aborts any in-flight list request when resetting and guards `isLoading` with a monotonic request ID.
   *
   * @param reset - When `true`, clears existing entries and fetches from offset `0`.
   */
  async function loadEntries(reset = true): Promise<void> {
    const api = authStore.api
    if (!api) return
    if (!reset && isLoading.value) return

    if (reset) {
      streamResetSeq.value++
      activeAbortController?.abort()
      activeAbortController = new AbortController()
      markedReadSinceReset.value = 0
    }
    const requestId = ++latestRequestId
    const signal = activeAbortController?.signal
    const offset = reset
      ? 0
      : isUnreadQuery()
        ? Math.max(0, rawItems.value.length - markedReadSinceReset.value)
        : rawItems.value.length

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

      if (requestId !== latestRequestId) return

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
      if (requestId !== latestRequestId) return
      const msg = error instanceof Error ? error.message : 'Failed to load entries'
      lastError.value = msg
      showToast(msg, 'error')
    } finally {
      if (requestId === latestRequestId) {
        isLoading.value = false
      }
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
   * Restores an entry selection from a URL deep link (`?entry=<id>`), fetching it directly
   * via `/v1/entries/{id}` when it is not present in the currently loaded list page.
   */
  async function restoreEntrySelection(entryId: number): Promise<void> {
    const existing = rawItems.value.find((e) => e.id === entryId)
    if (existing) {
      await selectEntry(entryId)
      return
    }
    const api = authStore.api
    if (!api) return
    try {
      const fetched = await api.getEntry(entryId)
      fallbackEntry.value = fetched
      activeEntryId.value = fetched.id
      if (preferencesStore.reading.defaultFetchFullText && !fullContentCache[fetched.id]) {
        await fetchFullContent(fetched.id)
      }
    } catch {
      // Entry may have been purged; keep stream view without blocking
      activeEntryId.value = null
      fallbackEntry.value = null
    }
  }

  /**
   * Optimistically marks a batch of entry IDs as `'read'` and rolls back on failure
   * using relative clamped deltas so concurrent mutations remain accurate.
   */
  async function markIdsAsRead(entryIds: number[]): Promise<boolean> {
    const api = authStore.api
    if (!api || entryIds.length === 0) return false

    const changedEntries = rawItems.value.filter(
      (e) => entryIds.includes(e.id) && e.status === 'unread',
    )
    if (changedEntries.length === 0) return true

    const appliedDeltas = new Map<number, number>()
    for (const entry of changedEntries) {
      entry.status = 'read'
      const applied = subscriptionsStore.adjustFeedUnread(entry.feed_id, -1)
      appliedDeltas.set(entry.feed_id, (appliedDeltas.get(entry.feed_id) ?? 0) + applied)
    }
    if (isUnreadQuery()) {
      markedReadSinceReset.value += changedEntries.length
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
      if (isUnreadQuery()) {
        markedReadSinceReset.value = Math.max(0, markedReadSinceReset.value - changedEntries.length)
      }
      for (const [feedId, applied] of appliedDeltas) {
        if (applied !== 0) {
          subscriptionsStore.adjustFeedUnread(feedId, -applied)
        }
      }
      const msg = error instanceof Error ? error.message : 'Failed to update read status'
      lastError.value = msg
      showToast(msg, 'error')
      return false
    }
  }

  function findEntryById(entryId: number): MinifluxEntry | undefined {
    return (
      rawItems.value.find((e) => e.id === entryId) ??
      (fallbackEntry.value?.id === entryId ? fallbackEntry.value : undefined)
    )
  }

  /**
   * Optimistically toggles read/unread status for a single entry, rolling back on API failure
   * via the exact clamped counter delta applied.
   */
  async function toggleReadStatus(entryId: number): Promise<boolean> {
    const api = authStore.api
    const entry = findEntryById(entryId)
    if (!api || !entry) return false

    const prevStatus: EntryStatus = entry.status
    const nextStatus: EntryStatus = prevStatus === 'unread' ? 'read' : 'unread'

    entry.status = nextStatus
    const appliedDelta = subscriptionsStore.adjustFeedUnread(
      entry.feed_id,
      nextStatus === 'read' ? -1 : 1,
    )
    if (isUnreadQuery()) {
      markedReadSinceReset.value = Math.max(
        0,
        markedReadSinceReset.value + (nextStatus === 'read' ? 1 : -1),
      )
    }

    try {
      await api.updateEntriesStatus([entryId], nextStatus)
      return true
    } catch (error) {
      entry.status = prevStatus
      if (appliedDelta !== 0) {
        subscriptionsStore.adjustFeedUnread(entry.feed_id, -appliedDelta)
      }
      if (isUnreadQuery()) {
        markedReadSinceReset.value = Math.max(
          0,
          markedReadSinceReset.value + (nextStatus === 'read' ? -1 : 1),
        )
      }
      const msg = error instanceof Error ? error.message : 'Failed to toggle read status'
      lastError.value = msg
      showToast(msg, 'error')
      return false
    }
  }

  /**
   * Optimistically toggles the starred/bookmark state of an entry, rolling back on failure.
   */
  async function toggleBookmark(entryId: number): Promise<boolean> {
    const api = authStore.api
    const entry = findEntryById(entryId)
    if (!api || !entry) return false

    const prevStarred = entry.starred
    entry.starred = !prevStarred

    try {
      await api.toggleBookmark(entryId)
      return true
    } catch (error) {
      entry.starred = prevStarred
      const msg = error instanceof Error ? error.message : 'Failed to toggle bookmark'
      lastError.value = msg
      showToast(msg, 'error')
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
      const msg = error instanceof Error ? error.message : 'Failed to fetch full content'
      lastError.value = msg
      showToast(msg, 'error')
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
      const msg = error instanceof Error ? error.message : 'Failed to save entry'
      lastError.value = msg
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

  /** Clears all entries, selection, and cached scraped content (e.g. on logout/account switch). */
  function resetState(): void {
    activeAbortController?.abort()
    activeAbortController = null
    latestRequestId++
    rawItems.value = []
    fallbackEntry.value = null
    total.value = 0
    activeScope.value = { type: 'all' }
    activeEntryId.value = null
    isLoading.value = false
    isFetchingFullText.value = false
    lastError.value = null
    markedReadSinceReset.value = 0
    filters.status = 'all'
    filters.search = ''
    filters.dateRange = 'all'
    for (const key of Object.keys(fullContentCache)) {
      delete fullContentCache[Number(key)]
    }
    for (const key of Object.keys(showingFullContent)) {
      delete showingFullContent[Number(key)]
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
    streamResetSeq,
    fullContentCache,
    showingFullContent,
    setScope,
    setSearch,
    setFilters,
    loadEntries,
    selectEntry,
    restoreEntrySelection,
    markIdsAsRead,
    toggleReadStatus,
    toggleBookmark,
    fetchFullContent,
    saveToIntegration,
    markAllLoadedAsReadLocally,
    resetState,
  }
})
