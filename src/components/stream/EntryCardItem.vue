<script lang="ts">
/**
 * Folo-inspired rich feed card item displaying cover image preview, summary, and source meta.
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
import { extractEntryCoverImage, extractEntrySummary } from '@/utils/entryExtract'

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
const coverUrl = computed(() => extractEntryCoverImage(props.entry))
const snippet = computed(() => extractEntrySummary(props.entry, 130))
const timeLabel = computed(() => formatRelativeTime(props.entry.published_at, locale.value))
</script>

<template>
  <article
    data-testid="entry-card-item"
    :data-entry-id="entry.id"
    :class="[
      'p-3 rounded-xl border transition-colors cursor-pointer select-none',
      active
        ? 'bg-[var(--bg-active)] border-[var(--accent)]/40'
        : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]',
      !isUnread && !active ? 'opacity-75' : '',
    ]"
    @click="emit('select', entry.id)"
  >
    <div v-if="coverUrl" class="mb-2.5 rounded-lg overflow-hidden bg-[var(--bg-elevated)] aspect-[16/9]">
      <img :src="coverUrl" :alt="entry.title" class="w-full h-full object-cover" loading="lazy" />
    </div>

    <div class="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] mb-1">
      <span v-if="isUnread" class="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0" />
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

    <h3 class="text-sm font-semibold leading-snug line-clamp-2 text-[var(--text-primary)]">
      {{ entry.title }}
    </h3>

    <p v-if="snippet" class="mt-1.5 text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
      {{ snippet }}
    </p>
  </article>
</template>
