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
import { onMounted, ref } from 'vue'
import ReaderShell, { type MobilePane } from '@/components/layout/ReaderShell.vue'
import FeedSidebar from '@/components/sidebar/FeedSidebar.vue'
import EntryStream from '@/components/stream/EntryStream.vue'
import { useEntriesStore } from '@/stores/entries'
import { useSubscriptionsStore } from '@/stores/subscriptions'

const subscriptionsStore = useSubscriptionsStore()
const entriesStore = useEntriesStore()

const mobilePane = ref<MobilePane>('stream')
const tabletDrawerOpen = ref(false)
const streamRef = ref<InstanceType<typeof EntryStream> | null>(null)

onMounted(async () => {
  await Promise.all([subscriptionsStore.fetchAll(), entriesStore.loadEntries(true)])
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
      <div class="p-4 text-xs text-[var(--text-secondary)]">EntryReader loading in Task 9...</div>
    </template>
  </ReaderShell>
</template>
