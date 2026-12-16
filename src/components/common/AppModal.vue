<script lang="ts">
/**
 * Glassmorphic accessible modal dialog with Escape-key and backdrop dismissal.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { onKeyStroke } from '@vueuse/core'

const props = withDefaults(
  defineProps<{
    /** Controls dialog visibility. */
    open: boolean
    /** Header title text. */
    title: string
    /** Tailwind max-width class (e.g. `max-w-lg`). */
    maxWidthClass?: string
  }>(),
  {
    maxWidthClass: 'max-w-lg',
  },
)

const emit = defineEmits<{
  /** Fired when user requests closing the modal. */
  close: []
}>()

onKeyStroke('Escape', (e) => {
  if (props.open) {
    e.preventDefault()
    emit('close')
  }
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      @mousedown.self="emit('close')"
    >
      <div
        :class="[
          'glass-panel w-full rounded-2xl overflow-hidden text-[var(--text-primary)]',
          maxWidthClass,
        ]"
      >
        <div
          class="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-hairline)]"
        >
          <h2 class="text-[15px] font-semibold tracking-tight">{{ title }}</h2>
          <button
            type="button"
            class="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            aria-label="Close"
            @click="emit('close')"
          >
            <Icon icon="mingcute:close-line" class="w-4 h-4" />
          </button>
        </div>
        <div class="p-5 max-h-[78vh] overflow-y-auto">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>
