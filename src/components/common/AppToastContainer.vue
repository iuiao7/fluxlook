<script lang="ts">
/**
 * Global toast notification stack mounted at the bottom-right corner.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { useToast } from '@/composables/useToast'

const { toasts, dismissToast } = useToast()
</script>

<template>
  <div
    class="fixed bottom-4 right-4 z-[70] flex flex-col gap-2 max-w-sm pointer-events-none"
    aria-live="polite"
  >
    <div
      v-for="item in toasts"
      :key="item.id"
      class="glass-panel pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium text-[var(--text-primary)]"
    >
      <Icon
        :icon="
          item.type === 'error'
            ? 'mingcute:alert-line'
            : item.type === 'success'
              ? 'mingcute:check-circle-line'
              : 'mingcute:rss-line'
        "
        :class="[
          'w-4 h-4 shrink-0',
          item.type === 'error'
            ? 'text-[var(--color-danger)]'
            : item.type === 'success'
              ? 'text-[var(--color-success)]'
              : 'text-[var(--accent)]',
        ]"
      />
      <span class="flex-1">{{ item.text }}</span>
      <button
        type="button"
        class="p-0.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
        @click="dismissToast(item.id)"
      >
        <Icon icon="mingcute:close-line" class="w-3.5 h-3.5" />
      </button>
    </div>
  </div>
</template>
