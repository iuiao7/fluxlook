<script lang="ts">
/**
 * Single subscription feed row in the sidebar with lazy favicon, unread badge,
 * crawl error indicator, and quick edit trigger.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Icon } from '@iconify/vue'
import { useSubscriptionsStore } from '@/stores/subscriptions'
import type { MinifluxFeed } from '@/types'

const props = defineProps<{
  /** Feed entity to render. */
  feed: MinifluxFeed
  /** Whether this feed is currently selected in the reader. */
  active: boolean
}>()

const emit = defineEmits<{
  select: [feedId: number]
  edit: [feed: MinifluxFeed]
}>()

const subscriptionsStore = useSubscriptionsStore()

const unreadCount = computed(() => subscriptionsStore.counters.unreads[props.feed.id] ?? 0)
const iconDataUri = computed(() => subscriptionsStore.icons[props.feed.id] ?? null)

onMounted(() => {
  if (props.feed.icon?.icon_id && !iconDataUri.value) {
    void subscriptionsStore.fetchFeedIcon(props.feed.id)
  }
})
</script>

<template>
  <div
    :data-testid="`feed-item-${feed.id}`"
    :class="[
      'group flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer select-none',
      active
        ? 'bg-[var(--bg-active)] text-[var(--accent)] font-medium'
        : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]',
    ]"
    @click="emit('select', feed.id)"
  >
    <img
      v-if="iconDataUri"
      :src="iconDataUri"
      :alt="feed.title"
      class="w-4 h-4 rounded-xs object-contain shrink-0"
    />
    <Icon
      v-else
      icon="mingcute:rss-line"
      class="w-4 h-4 shrink-0 text-[var(--text-tertiary)]"
    />

    <span class="flex-1 truncate">{{ feed.title }}</span>

    <span
      v-if="feed.parsing_error_count > 0"
      :data-testid="`feed-error-badge-${feed.id}`"
      :title="feed.parsing_error_message || 'Crawl error'"
      class="text-[var(--color-danger)] shrink-0"
    >
      <Icon icon="mingcute:alert-line" class="w-3.5 h-3.5" />
    </span>

    <button
      type="button"
      class="opacity-0 group-hover:opacity-100 p-0.5 rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-opacity cursor-pointer"
      title="Edit feed"
      @click.stop="emit('edit', feed)"
    >
      <Icon icon="mingcute:edit-2-line" class="w-3.5 h-3.5" />
    </button>

    <span
      v-if="unreadCount > 0"
      class="text-[11px] tabular-nums font-medium text-[var(--text-secondary)] shrink-0 min-w-[16px] text-right"
    >
      {{ unreadCount }}
    </span>
  </div>
</template>
