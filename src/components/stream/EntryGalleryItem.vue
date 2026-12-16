<script lang="ts">
/**
 * Visual gallery grid tile surfacing cover photography or fallback typographic card.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import type { MinifluxEntry } from '@/types'
import { extractEntryCoverImage } from '@/utils/entryExtract'

const props = defineProps<{
  entry: MinifluxEntry
  feedTitle: string
  active: boolean
}>()

const emit = defineEmits<{
  select: [id: number]
}>()

const coverUrl = computed(() => extractEntryCoverImage(props.entry))
const isUnread = computed(() => props.entry.status === 'unread')
</script>

<template>
  <article
    data-testid="entry-gallery-item"
    :data-entry-id="entry.id"
    :class="[
      'rounded-xl overflow-hidden border transition-colors cursor-pointer select-none flex flex-col bg-[var(--bg-canvas)]',
      active ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]' : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]',
      !isUnread && !active ? 'opacity-75' : '',
    ]"
    @click="emit('select', entry.id)"
  >
    <div class="aspect-[4/3] bg-[var(--bg-elevated)] relative overflow-hidden">
      <img
        v-if="coverUrl"
        :src="coverUrl"
        :alt="entry.title"
        class="w-full h-full object-cover"
        loading="lazy"
      />
      <div
        v-else
        class="w-full h-full flex items-center justify-center p-3 text-center text-xs text-[var(--text-tertiary)]"
      >
        <Icon icon="mingcute:pic-line" class="w-6 h-6" />
      </div>
      <span
        v-if="isUnread"
        class="absolute top-2 left-2 w-2 h-2 rounded-full bg-[var(--accent)] shadow-xs"
      />
    </div>
    <div class="p-2">
      <p class="text-xs font-medium line-clamp-2 leading-snug text-[var(--text-primary)]">
        {{ entry.title }}
      </p>
      <p class="mt-1 text-[10px] text-[var(--text-tertiary)] truncate">{{ feedTitle }}</p>
    </div>
  </article>
</template>
