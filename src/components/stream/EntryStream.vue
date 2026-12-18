<script lang="ts">
/**
 * Middle EntryStream pane rendering date-grouped, deduplicated entries in a
 * Folo-inspired compact timeline with right-aligned cover thumbnails, scroll/hover-to-read,
 * quick Unread/All switching, and pagination.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { tryOnScopeDispose } from '@vueuse/core'
import AppButton from '@/components/common/AppButton.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import { useAutoMarkRead } from '@/composables/useAutoMarkRead'
import { useHoverMarkRead } from '@/composables/useHoverMarkRead'
import { useI18n } from '@/composables/useI18n'
import { useInfiniteScroll } from '@/composables/useInfiniteScroll'
import { useToast } from '@/composables/useToast'
import { useEntriesStore } from '@/stores/entries'
import { usePreferencesStore } from '@/stores/preferences'
import { useSubscriptionsStore } from '@/stores/subscriptions'
import type { MinifluxEntry } from '@/types'
import { formatDateGroupLabel } from '@/utils/date'
import EntryListItem from './EntryListItem.vue'
import StreamHeader from './StreamHeader.vue'

interface DateGroupSection {
  label: string
  entries: MinifluxEntry[]
}

const emit = defineEmits<{
  entrySelected: [id: number]
  openDrawer: []
}>()

const entriesStore = useEntriesStore()
const subscriptionsStore = useSubscriptionsStore()
const preferencesStore = usePreferencesStore()
const { t, locale } = useI18n()
const { showToast } = useToast()

const headerRef = ref<InstanceType<typeof StreamHeader> | null>(null)
const listContainerRef = ref<HTMLElement | null>(null)
const loadMoreSentinelRef = ref<HTMLElement | null>(null)

const scopeTitle = computed<string>(() => {
  const scope = entriesStore.activeScope
  if (scope.type === 'feed') {
    return subscriptionsStore.feedById.get(scope.feedId)?.title ?? t('common.unknownFeed')
  }
  if (scope.type === 'category') {
    return subscriptionsStore.categoryById.get(scope.categoryId)?.title ?? t('sidebar.categories')
  }
  if (scope.type === 'all') return t('sidebar.all')
  if (scope.type === 'starred') return t('sidebar.starred')
  if (scope.type === 'history') return t('sidebar.history')
  return t('sidebar.unread')
})

const groupedSections = computed<DateGroupSection[]>(() => {
  const sections: DateGroupSection[] = []
  for (const entry of entriesStore.items) {
    const label = formatDateGroupLabel(entry.published_at, locale.value) || t('common.noData')
    const current = sections[sections.length - 1]
    if (current && current.label === label) {
      current.entries.push(entry)
    } else {
      sections.push({ label, entries: [entry] })
    }
  }
  return sections
})

const isResettingStream = ref(false)
const autoReadEnabled = computed(
  () => preferencesStore.reading.autoMarkReadOnScroll && !isResettingStream.value,
)
const hoverReadEnabled = computed(() => preferencesStore.reading.autoMarkReadOnHover)

const { observeEntry } = useAutoMarkRead(listContainerRef, autoReadEnabled, (ids) => {
  void entriesStore.markIdsAsRead(ids)
})

const {
  handleHoverEnter,
  handleHoverLeave,
  clearPending: clearPendingHover,
} = useHoverMarkRead(hoverReadEnabled, (id) => {
  void entriesStore.markIdsAsRead([id])
})

const canAutoLoadMore = computed(
  () => entriesStore.hasMore && !entriesStore.isLoading && !entriesStore.lastError,
)

const { checkNearBottom } = useInfiniteScroll(
  listContainerRef,
  loadMoreSentinelRef,
  canAutoLoadMore,
  () => {
    void entriesStore.loadEntries(false)
  },
)

watch(() => entriesStore.activeScope, clearPendingHover)

let resetReleaseHandle: number | ReturnType<typeof setTimeout> | null = null

function cancelScheduledResetRelease(): void {
  if (resetReleaseHandle === null) return
  if (typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(resetReleaseHandle as number)
  } else {
    clearTimeout(resetReleaseHandle as ReturnType<typeof setTimeout>)
  }
  resetReleaseHandle = null
}

function scheduleResetRelease(): void {
  cancelScheduledResetRelease()
  const release = () => {
    resetReleaseHandle = null
    if (listContainerRef.value) {
      listContainerRef.value.scrollTop = 0
    }
    isResettingStream.value = false
  }
  if (typeof requestAnimationFrame === 'function') {
    resetReleaseHandle = requestAnimationFrame(release)
  } else {
    resetReleaseHandle = setTimeout(release, 0)
  }
}

// Reset scroll position before/when refreshing or changing scope/filters so auto-mark-read
// never fires for articles sitting above a stale mid-list scroll offset.
watch(
  () => entriesStore.streamResetSeq,
  () => {
    cancelScheduledResetRelease()
    isResettingStream.value = true
    clearPendingHover()
    if (listContainerRef.value) {
      listContainerRef.value.scrollTop = 0
    }
  },
  { flush: 'sync' },
)

watch(
  () => [entriesStore.streamResetSeq, entriesStore.isLoading] as const,
  ([, loading]) => {
    if (!isResettingStream.value || loading) return
    if (listContainerRef.value) {
      listContainerRef.value.scrollTop = 0
    }
    scheduleResetRelease()
  },
  { flush: 'post' },
)

tryOnScopeDispose(cancelScheduledResetRelease)

function resolveFeedTitle(feedId: number, fallbackTitle?: string): string {
  return (
    subscriptionsStore.feedById.get(feedId)?.title ?? fallbackTitle ?? t('common.unknownFeed')
  )
}

function handleSelectEntry(id: number): void {
  void entriesStore.selectEntry(id)
  emit('entrySelected', id)
}

function handleToggleUnreadOnly(): void {
  const scope = entriesStore.activeScope
  if (scope.type === 'unread') {
    entriesStore.setScope({ type: 'all' })
  } else if (scope.type === 'history') {
    return
  } else {
    const nextStatus = entriesStore.filters.status === 'unread' ? 'all' : 'unread'
    entriesStore.setFilters({ status: nextStatus })
  }
  void entriesStore.loadEntries(true)
}

async function handleMarkAllRead(): Promise<void> {
  try {
    await subscriptionsStore.markScopeAsRead(entriesStore.activeScope)
    entriesStore.markAllLoadedAsReadLocally()
    showToast(t('stream.markAllRead'), 'success')
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Failed to mark all as read', 'error')
  }
}

watch(
  () => entriesStore.activeEntryId,
  (activeId) => {
    if (!activeId || !listContainerRef.value) return
    const el = listContainerRef.value.querySelector(`[data-entry-id="${activeId}"]`)
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' })
    }
  },
)

defineExpose({
  focusSearch: () => headerRef.value?.focusSearch(),
})
</script>

<template>
  <div class="h-full flex flex-col overflow-hidden bg-background">
    <StreamHeader
      ref="headerRef"
      :title="scopeTitle"
      :scope-type="entriesStore.activeScope.type"
      :total-count="entriesStore.total"
      :search-query="entriesStore.filters.search"
      :status-filter="entriesStore.filters.status"
      :date-range="entriesStore.filters.dateRange"
      :direction="entriesStore.filters.direction"
      :sidebar-collapsed="preferencesStore.sidebarCollapsed"
      :loading="entriesStore.isLoading"
      @update:search-query="(q) => entriesStore.setSearch(q)"
      @update:status-filter="
        (st) => {
          entriesStore.setFilters({ status: st })
          void entriesStore.loadEntries(true)
        }
      "
      @update:date-range="
        (dr) => {
          entriesStore.setFilters({ dateRange: dr })
          void entriesStore.loadEntries(true)
        }
      "
      @update:direction="
        (dir) => {
          entriesStore.setFilters({ direction: dir })
          void entriesStore.loadEntries(true)
        }
      "
      @toggle-unread-only="handleToggleUnreadOnly"
      @submit-search="() => void entriesStore.loadEntries(true)"
      @refresh="() => void entriesStore.loadEntries(true)"
      @mark-all-read="handleMarkAllRead"
      @expand-sidebar="preferencesStore.sidebarCollapsed = false"
      @open-drawer="emit('openDrawer')"
    />

    <div
      ref="listContainerRef"
      data-testid="entry-stream-scroll"
      class="flex-1 overflow-y-auto"
      @scroll.passive="checkNearBottom"
    >
      <EmptyState
        v-if="!entriesStore.isLoading && entriesStore.items.length === 0"
        icon="mingcute:inbox-2-line"
        :title="t('stream.emptyTitle')"
        :description="t('stream.emptyDesc')"
      />

      <div v-else class="pb-4">
        <section v-for="section in groupedSections" :key="section.label">
          <h2 class="px-5 pt-3.5 pb-1 text-sm font-semibold text-foreground">
            {{ section.label }}
          </h2>
          <div class="px-1.5 divide-y divide-border/50">
            <div
              v-for="entry in section.entries"
              :key="entry.id"
              :ref="(el) => observeEntry(el as HTMLElement | null, entry.id)"
              class="py-0.5"
            >
              <EntryListItem
                :entry="entry"
                :feed-title="resolveFeedTitle(entry.feed_id, entry.feed?.title)"
                :feed-icon="subscriptionsStore.icons[entry.feed_id] ?? null"
                :active="entriesStore.activeEntryId === entry.id"
                @select="handleSelectEntry"
                @hover-enter="(id) => handleHoverEnter(id, entry.status)"
                @hover-leave="handleHoverLeave"
              />
            </div>
          </div>
        </section>
      </div>

      <div
        v-if="entriesStore.hasMore"
        ref="loadMoreSentinelRef"
        data-testid="load-more-sentinel"
        class="py-3 flex justify-center"
      >
        <AppButton
          data-testid="load-more-btn"
          size="sm"
          :loading="entriesStore.isLoading"
          @click="() => void entriesStore.loadEntries(false)"
        >
          {{ entriesStore.isLoading ? t('common.loading') : t('common.loadMore') }}
        </AppButton>
      </div>
    </div>
  </div>
</template>
