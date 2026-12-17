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
import AppTooltip from '@/components/common/AppTooltip.vue'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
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
    class="h-12 px-4 border-b border-border bg-background/85 backdrop-blur-md flex items-center justify-between gap-2 shrink-0 sticky top-0 z-20"
  >
    <div class="flex items-center gap-1">
      <AppTooltip :content="t('reader.prev')">
        <Button
          variant="ghost"
          size="icon-sm"
          :disabled="!hasPrev"
          class="text-muted-foreground hover:text-foreground"
          :aria-label="t('reader.prev')"
          @click="emit('prev')"
        >
          <Icon icon="mingcute:up-line" class="w-4 h-4" />
        </Button>
      </AppTooltip>
      <AppTooltip :content="t('reader.next')">
        <Button
          variant="ghost"
          size="icon-sm"
          :disabled="!hasNext"
          class="text-muted-foreground hover:text-foreground"
          :aria-label="t('reader.next')"
          @click="emit('next')"
        >
          <Icon icon="mingcute:down-line" class="w-4 h-4" />
        </Button>
      </AppTooltip>
    </div>

    <div class="flex items-center gap-1">
      <AppTooltip :content="entry.status === 'unread' ? t('reader.markRead') : t('reader.markUnread')">
        <Button
          variant="ghost"
          size="icon-sm"
          class="text-muted-foreground hover:text-foreground"
          :aria-label="entry.status === 'unread' ? t('reader.markRead') : t('reader.markUnread')"
          @click="emit('toggleRead')"
        >
          <Icon
            :icon="entry.status === 'unread' ? 'mingcute:check-circle-line' : 'mingcute:eye-line'"
            class="w-4 h-4"
          />
        </Button>
      </AppTooltip>

      <AppTooltip :content="entry.starred ? t('reader.unstar') : t('reader.star')">
        <Button
          variant="ghost"
          size="icon-sm"
          :class="entry.starred ? 'text-[var(--color-starred)]' : 'text-muted-foreground hover:text-foreground'"
          :aria-label="entry.starred ? t('reader.unstar') : t('reader.star')"
          @click="emit('toggleStar')"
        >
          <Icon :icon="entry.starred ? 'mingcute:star-fill' : 'mingcute:star-line'" class="w-4 h-4" />
        </Button>
      </AppTooltip>

      <AppTooltip :content="showingFullText ? t('reader.showOriginalFeed') : t('reader.fetchFullText')">
        <Button
          :variant="showingFullText ? 'secondary' : 'ghost'"
          size="sm"
          data-testid="fetch-full-btn"
          :disabled="fetchingFullText"
          :class="showingFullText ? 'bg-primary/10 text-primary hover:bg-primary/15' : 'text-muted-foreground hover:text-foreground'"
          :aria-label="showingFullText ? t('reader.showOriginalFeed') : t('reader.fetchFullText')"
          @click="emit('fetchFullText')"
        >
          <Icon
            icon="mingcute:book-3-line"
            :class="['w-4 h-4', fetchingFullText ? 'animate-pulse' : '']"
          />
          <span class="hidden sm:inline">
            {{ showingFullText ? t('reader.showOriginalFeed') : t('reader.fetchFullText') }}
          </span>
        </Button>
      </AppTooltip>

      <Separator orientation="vertical" class="h-4 mx-0.5" />

      <AppTooltip :content="t('reader.saveIntegration')">
        <Button
          variant="ghost"
          size="icon-sm"
          class="text-muted-foreground hover:text-foreground"
          :aria-label="t('reader.saveIntegration')"
          @click="emit('saveIntegration')"
        >
          <Icon icon="mingcute:save-2-line" class="w-4 h-4" />
        </Button>
      </AppTooltip>

      <AppTooltip :content="t('reader.openOriginal')">
        <Button
          variant="ghost"
          size="icon-sm"
          class="text-muted-foreground hover:text-foreground"
          :aria-label="t('reader.openOriginal')"
          @click="emit('openOriginal')"
        >
          <Icon icon="mingcute:external-link-line" class="w-4 h-4" />
        </Button>
      </AppTooltip>

      <TypographyPopover />

      <AppTooltip :content="t('modal.shortcuts.title')">
        <Button
          variant="ghost"
          size="icon-sm"
          class="text-muted-foreground hover:text-foreground"
          :aria-label="t('modal.shortcuts.title')"
          @click="emit('showShortcuts')"
        >
          <Icon icon="mingcute:keyboard-line" class="w-4 h-4" />
        </Button>
      </AppTooltip>
    </div>
  </header>
</template>
