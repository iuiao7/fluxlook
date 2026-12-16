<script lang="ts">
/**
 * Middle EntryStream pane rendering filtered, deduplicated entries across
 * `list`, `card`, and `gallery` views with scroll-to-read support and pagination.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppButton from '@/components/common/AppButton.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import { useAutoMarkRead } from '@/composables/useAutoMarkRead'
import { useI18n } from '@/composables/useI18n'
import { useToast } from '@/composables/useToast'
import { useEntriesStore } from '@/stores/entries'
import { usePreferencesStore } from '@/stores/preferences'
import { useSubscriptionsStore } from '@/stores/subscriptions'
import type { ViewMode } from '@/types'
import EntryCardItem from './EntryCardItem.vue'
import EntryGalleryItem from './EntryGalleryItem.vue'
import EntryListItem from './EntryListItem.vue'
import StreamHeader from './StreamHeader.vue'

const emit = defineEmits<{
  entrySelected: [id: number]
  openDrawer: []
}>()

const entriesStore = useEntriesStore()
const subscriptionsStore = useSubscriptionsStore()
const preferencesStore = usePreferencesStore()
const { t } = useI18n()
const { showToast } = useToast()

const headerRef = ref<InstanceType<typeof StreamHeader> | null>(null)
const listContainerRef = ref<HTMLElement | null>(null)

const currentViewMode = computed<ViewMode>({
  get: () => preferencesStore.getViewModeForScope(entriesStore.activeScope),
  set: (mode) => preferencesStore.setViewModeForScope(entriesStore.activeScope, mode),
})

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

const autoReadEnabled = computed(() => preferencesStore.reading.autoMarkReadOnScroll)

const { observeEntry } = useAutoMarkRead(listContainerRef, autoReadEnabled, (ids) => {
  void entriesStore.markIdsAsRead(ids)
})

function resolveFeedTitle(feedId: number, fallbackTitle?: string): string {
  return (
    subscriptionsStore.feedById.get(feedId)?.title ?? fallbackTitle ?? t('common.unknownFeed')
  )
}

function handleSelectEntry(id: number): void {
  void entriesStore.selectEntry(id)
  emit('entrySelected', id)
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
  <div class="h-full flex flex-col overflow-hidden">
    <StreamHeader
      ref="headerRef"
      :title="scopeTitle"
      :scope-type="entriesStore.activeScope.type"
      :total-count="entriesStore.total"
      :view-mode="currentViewMode"
      :search-query="entriesStore.filters.search"
      :status-filter="entriesStore.filters.status"
      :date-range="entriesStore.filters.dateRange"
      :direction="entriesStore.filters.direction"
      :sidebar-collapsed="preferencesStore.sidebarCollapsed"
      :loading="entriesStore.isLoading"
      @update:view-mode="(m) => (currentViewMode = m)"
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
      @submit-search="() => void entriesStore.loadEntries(true)"
      @refresh="() => void entriesStore.loadEntries(true)"
      @mark-all-read="handleMarkAllRead"
      @expand-sidebar="preferencesStore.sidebarCollapsed = false"
      @open-drawer="emit('openDrawer')"
    />

    <div ref="listContainerRef" class="flex-1 overflow-y-auto p-2">
      <EmptyState
        v-if="!entriesStore.isLoading && entriesStore.items.length === 0"
        icon="mingcute:inbox-2-line"
        :title="t('stream.emptyTitle')"
        :description="t('stream.emptyDesc')"
      />

      <div v-else-if="currentViewMode === 'list'" class="space-y-1">
        <div
          v-for="entry in entriesStore.items"
          :key="entry.id"
          :ref="(el) => observeEntry(el as HTMLElement | null, entry.id)"
        >
          <EntryListItem
            :entry="entry"
            :feed-title="resolveFeedTitle(entry.feed_id, entry.feed?.title)"
            :feed-icon="subscriptionsStore.icons[entry.feed_id] ?? null"
            :active="entriesStore.activeEntryId === entry.id"
            @select="handleSelectEntry"
          />
        </div>
      </div>

      <div v-else-if="currentViewMode === 'card'" class="space-y-2.5">
        <div
          v-for="entry in entriesStore.items"
          :key="entry.id"
          :ref="(el) => observeEntry(el as HTMLElement | null, entry.id)"
        >
          <EntryCardItem
            :entry="entry"
            :feed-title="resolveFeedTitle(entry.feed_id, entry.feed?.title)"
            :feed-icon="subscriptionsStore.icons[entry.feed_id] ?? null"
            :active="entriesStore.activeEntryId === entry.id"
            @select="handleSelectEntry"
          />
        </div>
      </div>

      <div v-else class="grid grid-cols-2 gap-2">
        <div
          v-for="entry in entriesStore.items"
          :key="entry.id"
          :ref="(el) => observeEntry(el as HTMLElement | null, entry.id)"
        >
          <EntryGalleryItem
            :entry="entry"
            :feed-title="resolveFeedTitle(entry.feed_id, entry.feed?.title)"
            :active="entriesStore.activeEntryId === entry.id"
            @select="handleSelectEntry"
          />
        </div>
      </div>

      <div v-if="entriesStore.hasMore" class="py-3 flex justify-center">
        <AppButton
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
