<script lang="ts">
/**
 * Full-screen glassmorphic image lightbox supporting zoom in/out, keyboard left/right
 * slideshow navigation, and Escape dismissal.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { onKeyStroke } from '@vueuse/core'
import type { ArticleImage } from '@/composables/useArticleProcessor'

const props = defineProps<{
  open: boolean
  images: ArticleImage[]
  initialIndex: number
}>()

const emit = defineEmits<{
  close: []
}>()

const currentIndex = ref(props.initialIndex)
const scale = ref(1)

watch(
  () => [props.open, props.initialIndex] as const,
  ([isOpen, idx]) => {
    if (isOpen) {
      currentIndex.value = idx
      scale.value = 1
    }
  },
)

const currentImage = computed(() => props.images[currentIndex.value] ?? null)

function prevImage(): void {
  if (props.images.length <= 1) return
  currentIndex.value = (currentIndex.value - 1 + props.images.length) % props.images.length
  scale.value = 1
}

function nextImage(): void {
  if (props.images.length <= 1) return
  currentIndex.value = (currentIndex.value + 1) % props.images.length
  scale.value = 1
}

function zoomIn(): void {
  scale.value = Math.min(3, Number((scale.value + 0.25).toFixed(2)))
}

function zoomOut(): void {
  scale.value = Math.max(0.5, Number((scale.value - 0.25).toFixed(2)))
}

onKeyStroke('Escape', () => {
  if (props.open) emit('close')
})
onKeyStroke('ArrowLeft', () => {
  if (props.open) prevImage()
})
onKeyStroke('ArrowRight', () => {
  if (props.open) nextImage()
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open && currentImage"
      data-testid="image-lightbox"
      role="dialog"
      aria-modal="true"
      class="fixed inset-0 z-[80] bg-black/85 backdrop-blur-md flex flex-col text-white"
      @click.self="emit('close')"
    >
      <div class="h-12 px-4 flex items-center justify-between shrink-0">
        <span class="text-xs text-white/70 truncate max-w-md">
          {{ currentImage.alt || `${currentIndex + 1} / ${images.length}` }}
        </span>
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            class="p-2 rounded-lg hover:bg-white/10 cursor-pointer"
            @click="zoomOut"
          >
            <Icon icon="mingcute:zoom-out-line" class="w-4 h-4" />
          </button>
          <span class="text-xs tabular-nums w-12 text-center">{{ Math.round(scale * 100) }}%</span>
          <button
            type="button"
            class="p-2 rounded-lg hover:bg-white/10 cursor-pointer"
            @click="zoomIn"
          >
            <Icon icon="mingcute:zoom-in-line" class="w-4 h-4" />
          </button>
          <button
            type="button"
            data-testid="lightbox-close-btn"
            class="p-2 rounded-lg hover:bg-white/10 cursor-pointer ml-2"
            @click="emit('close')"
          >
            <Icon icon="mingcute:close-line" class="w-5 h-5" />
          </button>
        </div>
      </div>

      <div class="flex-1 min-h-0 flex items-center justify-center relative p-6 overflow-auto" @click.self="emit('close')">
        <button
          v-if="images.length > 1"
          type="button"
          class="absolute left-4 p-2.5 rounded-full bg-black/50 hover:bg-black/75 cursor-pointer"
          @click="prevImage"
        >
          <Icon icon="mingcute:left-line" class="w-5 h-5" />
        </button>

        <img
          :src="currentImage.src"
          :alt="currentImage.alt"
          referrerpolicy="no-referrer"
          class="max-h-full max-w-full object-contain transition-transform duration-150 select-none rounded-lg"
          :style="{ transform: `scale(${scale})` }"
        />

        <button
          v-if="images.length > 1"
          type="button"
          class="absolute right-4 p-2.5 rounded-full bg-black/50 hover:bg-black/75 cursor-pointer"
          @click="nextImage"
        >
          <Icon icon="mingcute:right-line" class="w-5 h-5" />
        </button>
      </div>
    </div>
  </Teleport>
</template>
