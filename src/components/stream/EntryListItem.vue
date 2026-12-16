<script lang="ts">
/**
 * Compact list-mode entry row displaying unread dot, feed title, timestamp, and title.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import { useI18n } from '@/composables/useI18n'
import type { MinifluxEntry } from '@/types'
import { formatRelativeTime } from '@/utils/date'
import { extractEntrySummary } from '@/utils/entryExtract'

const props = defineProps<{
  entry: MinifluxEntry
  feedTitle: string
  feedIcon?: string | null
  active: boolean
}>()

const emit = defineEmits<{
  select: [id: number]
}>()

const { locale } = useI18n()
const isUnread = computed(() => props.entry.status === 'unread')
const timeLabel = computed(() => formatRelativeTime(props.entry.published_at, locale.value))
const snippet = computed(() => extractEntrySummary(props.entry, 88))
</script>

<template>
  <article
    data-testid="entry-list-item"
    :data-entry-id="entry.id"
    :class="[
      'px-3 py-2.5 rounded-xl transition-colors cursor-pointer select-none border',
      active
        ? 'bg-[var(--bg-active)] border-[var(--accent)]/35'
        : 'border-transparent hover:bg-[var(--bg-hover)]',
      !isUnread && !active ? 'opacity-70' : '',
    ]"
    @click="emit('select', entry.id)"
  >
    <div class="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] mb-1">
      <span
        v-if="isUnread"
        class="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0"
      />
      <img
        v-if="feedIcon"
        :src="feedIcon"
        :alt="feedTitle"
        class="w-3.5 h-3.5 rounded-xs object-contain shrink-0"
      />
      <span class="truncate font-medium">{{ feedTitle }}</span>
      <Icon
        v-if="entry.starred"
        icon="mingcute:star-fill"
        class="w-3 h-3 text-[var(--color-starred)] shrink-0"
      />
      <span class="ml-auto shrink-0 tabular-nums text-[var(--text-tertiary)]">{{ timeLabel }}</span>
    </div>

    <h3 class="text-[13px] font-semibold leading-snug line-clamp-2 text-[var(--text-primary)]">
      {{ entry.title }}
    </h3>

    <p v-if="snippet" class="mt-1 text-xs text-[var(--text-secondary)] line-clamp-1">
      {{ snippet }}
    </p>
  </article>
</template>
