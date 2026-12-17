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
      'group flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-sm transition-colors cursor-pointer select-none',
      active
        ? 'bg-background text-primary shadow-xs border border-border/70'
        : 'text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground border border-transparent',
    ]"
    @click="emit('select', feed.id)"
  >
    <img
      v-if="iconDataUri"
      :src="iconDataUri"
      :alt="feed.title"
      referrerpolicy="no-referrer"
      class="w-4 h-4 rounded-xs object-contain shrink-0"
    />
    <Icon
      v-else
      icon="mingcute:rss-line"
      class="w-4 h-4 shrink-0 text-muted-foreground"
    />

    <span class="flex-1 truncate font-bold">{{ feed.title }}</span>

    <span
      v-if="feed.parsing_error_count > 0"
      :data-testid="`feed-error-badge-${feed.id}`"
      :title="feed.parsing_error_message || 'Crawl error'"
      class="text-destructive shrink-0"
    >
      <Icon icon="mingcute:alert-line" class="w-3.5 h-3.5" />
    </span>

    <button
      type="button"
      class="opacity-0 group-hover:opacity-100 p-0.5 rounded text-muted-foreground hover:text-foreground transition-opacity cursor-pointer"
      title="Edit feed"
      @click.stop="emit('edit', feed)"
    >
      <Icon icon="mingcute:edit-2-line" class="w-3.5 h-3.5" />
    </button>

    <span
      v-if="unreadCount > 0"
      class="text-xs tabular-nums font-medium text-muted-foreground shrink-0 min-w-[16px] text-right"
    >
      {{ unreadCount }}
    </span>
  </div>
</template>
