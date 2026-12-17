<script lang="ts">
/**
 * Main 3-pane FluxLook reader view orchestrating sidebar, entry stream,
 * article reader, management modals, global keyboard shortcuts, and bidirectional URL sync.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ReaderShell, { type MobilePane } from '@/components/layout/ReaderShell.vue'
import BatchManageModal from '@/components/modals/BatchManageModal.vue'
import CategoryModal from '@/components/modals/CategoryModal.vue'
import FeedEditModal from '@/components/modals/FeedEditModal.vue'
import SettingsModal from '@/components/modals/SettingsModal.vue'
import ShortcutHelpModal from '@/components/modals/ShortcutHelpModal.vue'
import SubscribeModal from '@/components/modals/SubscribeModal.vue'
import EntryReader from '@/components/reader/EntryReader.vue'
import FeedSidebar from '@/components/sidebar/FeedSidebar.vue'
import EntryStream from '@/components/stream/EntryStream.vue'
import { useKeyboardShortcuts } from '@/composables/useKeyboardShortcuts'
import { useToast } from '@/composables/useToast'
import { useEntriesStore } from '@/stores/entries'
import { usePreferencesStore } from '@/stores/preferences'
import { useSubscriptionsStore } from '@/stores/subscriptions'
import type { MinifluxFeed, ScopeTarget } from '@/types'
import {
  buildRouteLocationFromState,
  parseEntryIdFromRoute,
  parseFiltersFromRoute,
  parseScopeFromRoute,
} from '@/utils/routeSync'
import { sanitizeExternalUrl } from '@/utils/url'

const route = useRoute()
const router = useRouter()
const subscriptionsStore = useSubscriptionsStore()
const entriesStore = useEntriesStore()
const preferencesStore = usePreferencesStore()
const { showToast } = useToast()

const mobilePane = ref<MobilePane>('stream')
const tabletDrawerOpen = ref(false)
const streamRef = ref<InstanceType<typeof EntryStream> | null>(null)
const readyForRouteSync = ref(false)
let isApplyingRoute = false

const subscribeOpen = ref(false)
const settingsOpen = ref(false)
const categoryOpen = ref(false)
const editingCategoryId = ref<number | null>(null)
const batchManageOpen = ref(false)
const shortcutsOpen = ref(false)
const editingFeed = ref<MinifluxFeed | null>(null)

const anyModalOpen = computed(
  () =>
    subscribeOpen.value ||
    settingsOpen.value ||
    categoryOpen.value ||
    batchManageOpen.value ||
    shortcutsOpen.value ||
    editingFeed.value !== null,
)

function sameScope(a: ScopeTarget, b: ScopeTarget): boolean {
  if (a.type !== b.type) return false
  if (a.type === 'category' && b.type === 'category') return a.categoryId === b.categoryId
  if (a.type === 'feed' && b.type === 'feed') return a.feedId === b.feedId
  return true
}

function stepActiveEntry(delta: -1 | 1): void {
  const list = entriesStore.items
  if (list.length === 0) return
  const currentIdx =
    entriesStore.activeEntryId === null
      ? -1
      : list.findIndex((item) => item.id === entriesStore.activeEntryId)
  const nextIdx = currentIdx === -1 ? 0 : Math.min(list.length - 1, Math.max(0, currentIdx + delta))
  const target = list[nextIdx]
  if (target) {
    void entriesStore.selectEntry(target.id)
  }
}

useKeyboardShortcuts(
  {
    nextEntry: () => stepActiveEntry(1),
    prevEntry: () => stepActiveEntry(-1),
    toggleRead: () => {
      if (entriesStore.activeEntryId !== null) {
        void entriesStore.toggleReadStatus(entriesStore.activeEntryId)
      }
    },
    toggleStar: () => {
      if (entriesStore.activeEntryId !== null) {
        void entriesStore.toggleBookmark(entriesStore.activeEntryId)
      }
    },
    fetchFullText: () => {
      if (entriesStore.activeEntryId !== null) {
        void entriesStore.fetchFullContent(entriesStore.activeEntryId, true)
      }
    },
    openOriginal: () => {
      const safeUrl = sanitizeExternalUrl(entriesStore.activeEntry?.url)
      if (!safeUrl) return
      if (preferencesStore.reading.openOriginalInNewTab) {
        window.open(safeUrl, '_blank', 'noopener,noreferrer')
      } else {
        window.location.assign(safeUrl)
      }
    },
    refresh: () => {
      void entriesStore.loadEntries(true)
    },
    focusSearch: () => {
      streamRef.value?.focusSearch()
    },
    toggleSidebar: () => {
      preferencesStore.sidebarCollapsed = !preferencesStore.sidebarCollapsed
    },
    showHelp: () => {
      shortcutsOpen.value = true
    },
  },
  anyModalOpen,
)

// Push/replace URL whenever reader scope, selected entry, or filters change
watch(
  [
    () => entriesStore.activeScope,
    () => entriesStore.activeEntryId,
    () => entriesStore.filters.search,
    () => entriesStore.filters.status,
    () => entriesStore.filters.dateRange,
    () => entriesStore.filters.direction,
  ],
  ([, newEntry], [, oldEntry]) => {
    if (!readyForRouteSync.value || isApplyingRoute) return
    const nextLoc = buildRouteLocationFromState(
      entriesStore.activeScope,
      entriesStore.activeEntryId,
      entriesStore.filters,
    )
    const targetFullPath = router.resolve(nextLoc).fullPath
    if (targetFullPath === route.fullPath) return

    const prevPath = route.path
    if (targetFullPath.split('?')[0] !== prevPath || newEntry !== oldEntry) {
      void router.push(nextLoc)
    } else {
      void router.replace(nextLoc)
    }
  },
  { deep: true },
)

// Restore state when navigating via browser Back / Forward buttons
watch(
  () => route.fullPath,
  async () => {
    if (!readyForRouteSync.value) return
    const nextScope = parseScopeFromRoute(route)
    const nextFilters = parseFiltersFromRoute(
      route,
      nextScope,
      preferencesStore.reading.direction,
    )
    const nextEntryId = parseEntryIdFromRoute(route)

    const scopeChanged = !sameScope(nextScope, entriesStore.activeScope)
    const filtersChanged =
      nextFilters.status !== entriesStore.filters.status ||
      nextFilters.search !== entriesStore.filters.search ||
      nextFilters.dateRange !== entriesStore.filters.dateRange ||
      nextFilters.direction !== entriesStore.filters.direction

    if (!scopeChanged && !filtersChanged && nextEntryId === entriesStore.activeEntryId) {
      return
    }

    isApplyingRoute = true
    try {
      if (scopeChanged) {
        entriesStore.setScope(nextScope)
      }
      if (filtersChanged) {
        entriesStore.setFilters(nextFilters)
      }
      if (scopeChanged || filtersChanged) {
        await entriesStore.loadEntries(true)
      }
      if (nextEntryId !== null) {
        await entriesStore.restoreEntrySelection(nextEntryId)
        mobilePane.value = 'reader'
      } else {
        entriesStore.activeEntryId = null
      }
    } finally {
      isApplyingRoute = false
    }
  },
)

onMounted(async () => {
  isApplyingRoute = true
  try {
    const initialScope = parseScopeFromRoute(route)
    const initialFilters = parseFiltersFromRoute(
      route,
      initialScope,
      preferencesStore.reading.direction,
    )
    const initialEntryId = parseEntryIdFromRoute(route)

    entriesStore.setScope(initialScope)
    entriesStore.setFilters(initialFilters)

    await Promise.all([subscriptionsStore.fetchAll(), entriesStore.loadEntries(true)])

    if (initialEntryId !== null) {
      await entriesStore.restoreEntrySelection(initialEntryId)
      mobilePane.value = 'reader'
    }
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Failed to initialize workspace', 'error')
  } finally {
    isApplyingRoute = false
    readyForRouteSync.value = true
  }
})
</script>

<template>
  <ReaderShell
    v-model:mobile-pane="mobilePane"
    v-model:tablet-drawer-open="tabletDrawerOpen"
    :mobile-header-title="entriesStore.activeEntry?.title ?? ''"
  >
    <template #sidebar>
      <FeedSidebar
        @open-subscribe="subscribeOpen = true"
        @open-settings="settingsOpen = true"
        @open-categories="
          () => {
            editingCategoryId = null
            categoryOpen = true
          }
        "
        @open-batch-manage="batchManageOpen = true"
        @edit-feed="(feed) => (editingFeed = feed)"
        @edit-category="
          (cat) => {
            editingCategoryId = cat.id
            categoryOpen = true
          }
        "
        @scope-selected="
          () => {
            tabletDrawerOpen = false
            mobilePane = 'stream'
          }
        "
      />
    </template>

    <template #stream>
      <EntryStream
        ref="streamRef"
        @entry-selected="() => (mobilePane = 'reader')"
        @open-drawer="
          () => {
            tabletDrawerOpen = true
            mobilePane = 'sidebar'
          }
        "
      />
    </template>

    <template #reader>
      <EntryReader @show-shortcuts="shortcutsOpen = true" />
    </template>
  </ReaderShell>

  <SubscribeModal :open="subscribeOpen" @close="subscribeOpen = false" />
  <FeedEditModal :open="editingFeed !== null" :feed="editingFeed" @close="editingFeed = null" />
  <CategoryModal
    :open="categoryOpen"
    :initial-edit-category-id="editingCategoryId"
    @close="
      () => {
        categoryOpen = false
        editingCategoryId = null
      }
    "
  />
  <BatchManageModal :open="batchManageOpen" @close="batchManageOpen = false" />
  <SettingsModal :open="settingsOpen" @close="settingsOpen = false" />
  <ShortcutHelpModal :open="shortcutsOpen" @close="shortcutsOpen = false" />
</template>
