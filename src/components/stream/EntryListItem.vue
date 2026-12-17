<script lang="ts">
/**
 * Folo-style flat timeline article row with left unread indicator gutter,
 * vertically aligned feed icon, inline `Feed · Time` metadata, title, summary,
 * and right-aligned cover thumbnail when available.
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
  hoverEnter: [id: number]
  hoverLeave: [id: number]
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
      'relative pl-4 pr-2.5 py-2.5 rounded-lg transition-colors cursor-pointer select-none',
      active ? 'bg-accent' : 'hover:bg-accent/55',
    ]"
    @click="emit('select', entry.id)"
    @mouseenter="emit('hoverEnter', entry.id)"
    @mouseleave="emit('hoverLeave', entry.id)"
  >
    <span
      v-if="isUnread"
      class="absolute left-1.5 top-[16px] w-1.5 h-1.5 rounded-full bg-primary"
    />

    <div class="flex items-start gap-2">
      <!-- Feed icon column -->
      <img
        v-if="feedIcon"
        :src="feedIcon"
        :alt="feedTitle"
        referrerpolicy="no-referrer"
        class="w-4 h-4 rounded-xs object-contain shrink-0 mt-0.5"
      />
      <Icon
        v-else
        icon="mingcute:rss-line"
        class="w-4 h-4 text-muted-foreground/70 shrink-0 mt-0.5"
      />

      <!-- Title & summary -->
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-1 text-xs text-muted-foreground mb-0.5 min-w-0">
          <span class="truncate">{{ feedTitle }}</span>
          <span class="shrink-0">·</span>
          <span class="shrink-0 tabular-nums">{{ timeLabel }}</span>
          <Icon
            v-if="entry.starred"
            icon="mingcute:star-fill"
            class="w-3.5 h-3.5 text-[var(--color-starred)] shrink-0 ml-0.5"
          />
        </div>

        <h3
          :class="[
            'text-sm leading-snug line-clamp-2',
            isUnread ? 'font-semibold text-foreground' : 'font-medium text-muted-foreground',
          ]"
        >
          {{ entry.title }}
        </h3>

        <p v-if="snippet" class="mt-1 text-xs text-muted-foreground/85 line-clamp-2 leading-relaxed">
          {{ snippet }}
        </p>
      </div>

      <!-- Right cover thumbnail -->
      <div
        v-if="coverUrl"
        data-testid="entry-thumbnail"
        class="w-[72px] h-[72px] rounded-lg overflow-hidden bg-muted shrink-0 mt-0.5"
      >
        <img
          :src="coverUrl"
          :alt="entry.title"
          class="w-full h-full object-cover"
          loading="lazy"
          referrerpolicy="no-referrer"
        />
      </div>
    </div>
  </article>
</template>
