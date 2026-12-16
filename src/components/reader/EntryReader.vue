<script lang="ts">
/**
 * Right reading pane orchestrating `ReaderToolbar`, scrollable `ReaderCanvas`,
 * and calm empty state when no entry is selected.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import EmptyState from '@/components/common/EmptyState.vue'
import { useI18n } from '@/composables/useI18n'
import { useToast } from '@/composables/useToast'
import { useEntriesStore } from '@/stores/entries'
import { usePreferencesStore } from '@/stores/preferences'
import { useSubscriptionsStore } from '@/stores/subscriptions'
import { sanitizeExternalUrl } from '@/utils/url'
import ReaderCanvas from './ReaderCanvas.vue'
import ReaderToolbar from './ReaderToolbar.vue'

const emit = defineEmits<{
  showShortcuts: []
}>()

const entriesStore = useEntriesStore()
const subscriptionsStore = useSubscriptionsStore()
const preferencesStore = usePreferencesStore()
const { t } = useI18n()
const { showToast } = useToast()

const scrollContainerRef = ref<HTMLElement | null>(null)

const entry = computed(() => entriesStore.activeEntry)

const activeIndex = computed(() =>
  entriesStore.activeEntryId === null
    ? -1
    : entriesStore.items.findIndex((item) => item.id === entriesStore.activeEntryId),
)

const hasPrev = computed(() => activeIndex.value > 0)
const hasNext = computed(
  () => activeIndex.value >= 0 && activeIndex.value < entriesStore.items.length - 1,
)

const showingFullText = computed(() => {
  if (!entry.value) return false
  return Boolean(entriesStore.showingFullContent[entry.value.id])
})

const displayHtml = computed(() => {
  if (!entry.value) return ''
  if (showingFullText.value) {
    return entriesStore.fullContentCache[entry.value.id] ?? entry.value.content
  }
  return entry.value.content
})

const feedTitle = computed(() => {
  if (!entry.value) return ''
  return (
    subscriptionsStore.feedById.get(entry.value.feed_id)?.title ??
    entry.value.feed?.title ??
    t('common.unknownFeed')
  )
})

watch(
  () => entriesStore.activeEntryId,
  () => {
    if (scrollContainerRef.value) {
      scrollContainerRef.value.scrollTop = 0
    }
  },
)

function stepEntry(delta: -1 | 1): void {
  const list = entriesStore.items
  if (list.length === 0) return
  const targetIdx = activeIndex.value === -1 ? 0 : activeIndex.value + delta
  const target = list[targetIdx]
  if (target) {
    void entriesStore.selectEntry(target.id)
  }
}

function handleOpenOriginal(): void {
  const safeUrl = sanitizeExternalUrl(entry.value?.url)
  if (!safeUrl) return
  if (preferencesStore.reading.openOriginalInNewTab) {
    window.open(safeUrl, '_blank', 'noopener,noreferrer')
  } else {
    window.location.assign(safeUrl)
  }
}

async function handleSaveIntegration(): Promise<void> {
  if (!entry.value) return
  const ok = await entriesStore.saveToIntegration(entry.value.id)
  showToast(
    ok ? t('reader.saveIntegration') : entriesStore.lastError || 'Save failed',
    ok ? 'success' : 'error',
  )
}
</script>

<template>
  <div class="h-full flex flex-col overflow-hidden">
    <EmptyState
      v-if="!entry"
      data-testid="reader-empty"
      icon="mingcute:book-2-line"
      :title="t('reader.emptyTitle')"
      :description="t('reader.emptyDesc')"
    />

    <template v-else>
      <ReaderToolbar
        :entry="entry"
        :showing-full-text="showingFullText"
        :fetching-full-text="entriesStore.isFetchingFullText"
        :has-prev="hasPrev"
        :has-next="hasNext"
        @toggle-read="() => void entriesStore.toggleReadStatus(entry!.id)"
        @toggle-star="() => void entriesStore.toggleBookmark(entry!.id)"
        @fetch-full-text="() => void entriesStore.fetchFullContent(entry!.id, true)"
        @save-integration="handleSaveIntegration"
        @open-original="handleOpenOriginal"
        @prev="stepEntry(-1)"
        @next="stepEntry(1)"
        @show-shortcuts="emit('showShortcuts')"
      />

      <div ref="scrollContainerRef" class="flex-1 overflow-y-auto">
        <ReaderCanvas :entry="entry" :feed-title="feedTitle" :raw-html="displayHtml" />
      </div>
    </template>
  </div>
</template>
