<script lang="ts">
/**
 * Sanitized article reading canvas applying user typography preferences,
 * interactive code-block copy buttons, footnote smooth scrolling, and zoomable images.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { processArticleHtml } from '@/composables/useArticleProcessor'
import { useToast } from '@/composables/useToast'
import { usePreferencesStore } from '@/stores/preferences'
import type { MinifluxEntry } from '@/types'
import { formatFullDateTime } from '@/utils/date'
import { sanitizeExternalUrl } from '@/utils/url'
import AttachmentPlayer from './AttachmentPlayer.vue'
import ImageLightbox from './ImageLightbox.vue'

const props = defineProps<{
  entry: MinifluxEntry
  feedTitle: string
  rawHtml: string
}>()

const preferencesStore = usePreferencesStore()
const { t, locale } = useI18n()
const { showToast } = useToast()

const proseRef = ref<HTMLElement | null>(null)
const lightboxOpen = ref(false)
const lightboxIndex = ref(0)

const safeEntryUrl = computed(() => sanitizeExternalUrl(props.entry.url))

const processed = computed(() => processArticleHtml(props.rawHtml, props.entry.url))

const readingMinutes = computed(() =>
  props.entry.reading_time > 0 ? props.entry.reading_time : processed.value.readingTimeMinutes,
)

const fontFamilyVar = computed(() => {
  const f = preferencesStore.typography.fontFamily
  if (f === 'serif') return 'var(--font-serif)'
  if (f === 'mono') return 'var(--font-mono)'
  return 'var(--font-ui)'
})

const canvasStyle = computed(() => ({
  maxWidth: `${preferencesStore.typography.maxWidth}ch`,
  fontFamily: fontFamilyVar.value,
  fontSize: `${preferencesStore.typography.fontSize}px`,
  lineHeight: String(preferencesStore.typography.lineHeight),
}))

function attachCodeCopyButtons(): void {
  const root = proseRef.value
  if (!root) return
  for (const block of root.querySelectorAll('.flux-code-block')) {
    if (block.querySelector('.flux-code-copy')) continue
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'flux-code-copy'
    btn.textContent = t('reader.copyCode')
    btn.addEventListener('click', async () => {
      const code = block.querySelector('code')?.textContent ?? ''
      try {
        await navigator.clipboard.writeText(code)
        btn.textContent = t('reader.copied')
        showToast(t('reader.copied'), 'success', 1500)
        setTimeout(() => {
          btn.textContent = t('reader.copyCode')
        }, 1500)
      } catch {
        // Clipboard permission unavailable
      }
    })
    block.appendChild(btn)
  }
}

watch(
  () => processed.value.sanitizedHtml,
  async () => {
    await nextTick()
    attachCodeCopyButtons()
  },
  { immediate: true },
)

function handleProseClick(event: MouseEvent): void {
  const target = event.target as HTMLElement | null
  if (!target) return

  if (target.tagName === 'IMG') {
    const src = (target as HTMLImageElement).getAttribute('src') ?? ''
    const idx = processed.value.images.findIndex((img) => img.src === src)
    lightboxIndex.value = idx >= 0 ? idx : 0
    lightboxOpen.value = true
    return
  }

  const anchor = target.closest('a[href^="#"]') as HTMLAnchorElement | null
  if (anchor && proseRef.value) {
    const targetId = anchor.getAttribute('href')?.slice(1)
    if (!targetId) return
    const dest = proseRef.value.querySelector(`[id="${CSS.escape(targetId)}"]`)
    if (dest && typeof dest.scrollIntoView === 'function') {
      event.preventDefault()
      dest.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }
}
</script>

<template>
  <article class="mx-auto px-6 py-8 sm:px-10" :style="canvasStyle">
    <header
      class="mb-7 pb-6 border-b border-[var(--border-hairline)]"
      :class="preferencesStore.typography.titleAlign === 'center' ? 'text-center' : 'text-left'"
    >
      <div
        class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--text-secondary)] mb-3"
        :class="preferencesStore.typography.titleAlign === 'center' ? 'justify-center' : ''"
      >
        <span class="font-semibold text-[var(--accent)]">{{ feedTitle }}</span>
        <span>·</span>
        <span>{{ entry.author || t('common.anonymous') }}</span>
        <span>·</span>
        <time :datetime="entry.published_at">{{ formatFullDateTime(entry.published_at, locale) }}</time>
        <span>·</span>
        <span data-testid="reader-reading-time">
          {{ t('common.minutesRead', { count: readingMinutes }) }}
        </span>
      </div>

      <h1
        data-testid="reader-title"
        class="text-2xl sm:text-[28px] font-bold tracking-tight leading-snug text-[var(--text-primary)]"
      >
        <a
          v-if="safeEntryUrl"
          :href="safeEntryUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="hover:text-[var(--accent)] transition-colors"
        >
          {{ entry.title }}
        </a>
        <span v-else>{{ entry.title }}</span>
      </h1>
    </header>

    <!-- eslint-disable-next-line vue/no-v-html -- Sanitized via DOMPurify + DOM defense pass in processArticleHtml -->
    <div ref="proseRef" class="flux-prose" @click="handleProseClick" v-html="processed.sanitizedHtml" />

    <AttachmentPlayer v-if="entry.enclosures?.length" :enclosures="entry.enclosures" />

    <ImageLightbox
      :open="lightboxOpen"
      :images="processed.images"
      :initial-index="lightboxIndex"
      @close="lightboxOpen = false"
    />
  </article>
</template>
