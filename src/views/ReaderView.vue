<script lang="ts">
/**
 * Main 3-pane FluxBook reader view orchestrating sidebar, entry stream,
 * article reader, management modals, and global keyboard shortcuts.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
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
import type { MinifluxFeed } from '@/types'
import { sanitizeExternalUrl } from '@/utils/url'

const subscriptionsStore = useSubscriptionsStore()
const entriesStore = useEntriesStore()
const preferencesStore = usePreferencesStore()
const { showToast } = useToast()

const mobilePane = ref<MobilePane>('stream')
const tabletDrawerOpen = ref(false)
const streamRef = ref<InstanceType<typeof EntryStream> | null>(null)

const subscribeOpen = ref(false)
const settingsOpen = ref(false)
const categoryOpen = ref(false)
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

onMounted(async () => {
  try {
    await Promise.all([subscriptionsStore.fetchAll(), entriesStore.loadEntries(true)])
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Failed to initialize workspace', 'error')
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
        @open-categories="categoryOpen = true"
        @open-batch-manage="batchManageOpen = true"
        @edit-feed="(feed) => (editingFeed = feed)"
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
  <CategoryModal :open="categoryOpen" @close="categoryOpen = false" />
  <BatchManageModal :open="batchManageOpen" @close="batchManageOpen = false" />
  <SettingsModal :open="settingsOpen" @close="settingsOpen = false" />
  <ShortcutHelpModal :open="shortcutsOpen" @close="shortcutsOpen = false" />
</template>
