<script lang="ts">
/**
 * Lightweight anchored glassmorphic popover container with click-outside dismissal.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { ref } from 'vue'
import { onClickOutside, onKeyStroke } from '@vueuse/core'

withDefaults(
  defineProps<{
    /** Horizontal alignment relative to trigger wrapper. */
    align?: 'left' | 'right'
    /** Popover panel width class. */
    widthClass?: string
  }>(),
  {
    align: 'right',
    widthClass: 'w-72',
  },
)

const open = ref(false)
const rootRef = ref<HTMLElement | null>(null)

function toggle(): void {
  open.value = !open.value
}

function close(): void {
  open.value = false
}

onClickOutside(rootRef, close)
onKeyStroke('Escape', () => {
  if (open.value) close()
})

defineExpose({ open, toggle, close })
</script>

<template>
  <div ref="rootRef" class="relative inline-block">
    <div @click="toggle">
      <slot name="trigger" :open="open" />
    </div>
    <div
      v-if="open"
      :class="[
        'glass-panel absolute z-40 mt-2 rounded-xl p-3 text-sm',
        align === 'right' ? 'right-0' : 'left-0',
        widthClass,
      ]"
    >
      <slot :close="close" />
    </div>
  </div>
</template>
