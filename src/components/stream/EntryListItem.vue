<script lang="ts">
/**
 * Folo-style default article list row displaying feed metadata, title, summary,
 * and a right-aligned cover thumbnail when the article contains an image.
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
const timeLabel = computed(() => formatRelativeTime(props.entry.published_at, locale.value))
const snippet = computed(() => extractEntrySummary(props.entry, 110))
const coverUrl = computed(() => extractEntryCoverImage(props.entry))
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
    <div class="flex items-start gap-3">
      <div class="flex-1 min-w-0">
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

        <p v-if="snippet" class="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
          {{ snippet }}
        </p>
      </div>

      <div
        v-if="coverUrl"
        data-testid="entry-thumbnail"
        class="w-[72px] h-[72px] rounded-lg overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-hairline)] shrink-0 mt-0.5"
      >
        <img
          :src="coverUrl"
          :alt="entry.title"
          class="w-full h-full object-cover"
          loading="lazy"
        />
      </div>
    </div>
  </article>
</template>
