<script lang="ts">
/**
 * Renders entry media enclosures (audio podcast player, video player, or downloadable attachment links)
 * after validating media URLs against unsafe schemes.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import type { MinifluxEnclosure } from '@/types'
import { sanitizeExternalUrl } from '@/utils/url'

const props = defineProps<{
  enclosures: MinifluxEnclosure[]
}>()

const safeEnclosures = computed(() =>
  props.enclosures
    .map((item) => ({
      item,
      safeUrl: sanitizeExternalUrl(item.url, item.mime_type.startsWith('image/')),
    }))
    .filter((entry): entry is { item: MinifluxEnclosure; safeUrl: string } => entry.safeUrl !== null),
)
</script>

<template>
  <section
    v-if="safeEnclosures.length > 0"
    class="mt-8 pt-5 border-t border-[var(--border-hairline)] space-y-3"
  >
    <div
      v-for="{ item, safeUrl } in safeEnclosures"
      :key="item.id"
      class="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]"
    >
      <audio
        v-if="item.mime_type.startsWith('audio/')"
        data-testid="enclosure-audio"
        controls
        preload="none"
        :src="safeUrl"
        class="w-full"
      />
      <video
        v-else-if="item.mime_type.startsWith('video/')"
        data-testid="enclosure-video"
        controls
        preload="metadata"
        :src="safeUrl"
        class="w-full rounded-lg max-h-96"
      />
      <img
        v-else-if="item.mime_type.startsWith('image/')"
        :src="safeUrl"
        alt="Attachment"
        referrerpolicy="no-referrer"
        class="max-h-96 rounded-lg mx-auto"
      />
      <a
        v-else
        :href="safeUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-2 text-xs font-medium text-[var(--accent)] hover:underline"
      >
        <Icon icon="mingcute:download-2-line" class="w-4 h-4" />
        <span class="truncate">{{ safeUrl }}</span>
      </a>
    </div>
  </section>
</template>
