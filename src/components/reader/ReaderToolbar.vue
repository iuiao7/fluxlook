<script lang="ts">
/**
 * Sticky frosted reader action bar with read/unread toggle, bookmarking,
 * full-content scraping, third-party integration save, open original, typography, and prev/next.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { useI18n } from '@/composables/useI18n'
import type { MinifluxEntry } from '@/types'
import TypographyPopover from './TypographyPopover.vue'

defineProps<{
  entry: MinifluxEntry
  showingFullText: boolean
  fetchingFullText: boolean
  hasPrev: boolean
  hasNext: boolean
}>()

const emit = defineEmits<{
  toggleRead: []
  toggleStar: []
  fetchFullText: []
  saveIntegration: []
  openOriginal: []
  prev: []
  next: []
  showShortcuts: []
}>()

const { t } = useI18n()
</script>

<template>
  <header
    class="h-12 px-4 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/88 backdrop-blur-md flex items-center justify-between gap-2 shrink-0 sticky top-0 z-20"
  >
    <div class="flex items-center gap-1">
      <button
        type="button"
        :disabled="!hasPrev"
        class="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
        :title="t('reader.prev')"
        @click="emit('prev')"
      >
        <Icon icon="mingcute:up-line" class="w-4 h-4" />
      </button>
      <button
        type="button"
        :disabled="!hasNext"
        class="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
        :title="t('reader.next')"
        @click="emit('next')"
      >
        <Icon icon="mingcute:down-line" class="w-4 h-4" />
      </button>
    </div>

    <div class="flex items-center gap-1">
      <button
        type="button"
        class="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
        :title="entry.status === 'unread' ? t('reader.markRead') : t('reader.markUnread')"
        @click="emit('toggleRead')"
      >
        <Icon
          :icon="entry.status === 'unread' ? 'mingcute:check-circle-line' : 'mingcute:eye-line'"
          class="w-4 h-4"
        />
      </button>

      <button
        type="button"
        class="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] cursor-pointer"
        :class="entry.starred ? 'text-[var(--color-starred)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'"
        :title="entry.starred ? t('reader.unstar') : t('reader.star')"
        @click="emit('toggleStar')"
      >
        <Icon :icon="entry.starred ? 'mingcute:star-fill' : 'mingcute:star-line'" class="w-4 h-4" />
      </button>

      <button
        type="button"
        data-testid="fetch-full-btn"
        :disabled="fetchingFullText"
        class="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer"
        :class="
          showingFullText
            ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
        "
        :title="showingFullText ? t('reader.showOriginalFeed') : t('reader.fetchFullText')"
        @click="emit('fetchFullText')"
      >
        <Icon
          icon="mingcute:book-3-line"
          :class="['w-4 h-4', fetchingFullText ? 'animate-pulse' : '']"
        />
        <span class="hidden sm:inline">
          {{ showingFullText ? t('reader.showOriginalFeed') : t('reader.fetchFullText') }}
        </span>
      </button>

      <button
        type="button"
        class="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
        :title="t('reader.saveIntegration')"
        @click="emit('saveIntegration')"
      >
        <Icon icon="mingcute:save-2-line" class="w-4 h-4" />
      </button>

      <button
        type="button"
        class="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
        :title="t('reader.openOriginal')"
        @click="emit('openOriginal')"
      >
        <Icon icon="mingcute:external-link-line" class="w-4 h-4" />
      </button>

      <TypographyPopover />

      <button
        type="button"
        class="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
        :title="t('modal.shortcuts.title')"
        @click="emit('showShortcuts')"
      >
        <Icon icon="mingcute:keyboard-line" class="w-4 h-4" />
      </button>
    </div>
  </header>
</template>
