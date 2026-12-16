<script lang="ts">
/**
 * Renders entry media enclosures (audio podcast player, video player, or downloadable attachment links).
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import type { MinifluxEnclosure } from '@/types'

defineProps<{
  enclosures: MinifluxEnclosure[]
}>()
</script>

<template>
  <section
    v-if="enclosures.length > 0"
    class="mt-8 pt-5 border-t border-[var(--border-hairline)] space-y-3"
  >
    <div
      v-for="item in enclosures"
      :key="item.id"
      class="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]"
    >
      <audio
        v-if="item.mime_type.startsWith('audio/')"
        data-testid="enclosure-audio"
        controls
        preload="none"
        :src="item.url"
        class="w-full"
      />
      <video
        v-else-if="item.mime_type.startsWith('video/')"
        data-testid="enclosure-video"
        controls
        preload="metadata"
        :src="item.url"
        class="w-full rounded-lg max-h-96"
      />
      <img
        v-else-if="item.mime_type.startsWith('image/')"
        :src="item.url"
        alt="Attachment"
        class="max-h-96 rounded-lg mx-auto"
      />
      <a
        v-else
        :href="item.url"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-2 text-xs font-medium text-[var(--accent)] hover:underline"
      >
        <Icon icon="mingcute:download-2-line" class="w-4 h-4" />
        <span class="truncate">{{ item.url }}</span>
      </a>
    </div>
  </section>
</template>
