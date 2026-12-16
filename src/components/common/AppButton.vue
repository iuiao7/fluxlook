<script lang="ts">
/**
 * Reusable Folo-styled action button supporting primary (warm orange), secondary,
 * ghost, and danger variants across sm/md sizes.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    /** Visual style variant. */
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
    /** Button size preset. */
    size?: 'sm' | 'md'
    /** Native HTML button type. */
    type?: 'button' | 'submit' | 'reset'
    /** Disabled state. */
    disabled?: boolean
    /** Loading state showing subtle busy cursor and disabled interaction. */
    loading?: boolean
  }>(),
  {
    variant: 'secondary',
    size: 'md',
    type: 'button',
    disabled: false,
    loading: false,
  },
)

const variantClasses = computed(() => {
  switch (props.variant) {
    case 'primary':
      return 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] shadow-xs'
    case 'danger':
      return 'bg-[var(--color-danger)] text-white hover:opacity-90'
    case 'ghost':
      return 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
    default:
      return 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-hairline)] hover:bg-[var(--bg-hover)]'
  }
})

const sizeClasses = computed(() =>
  props.size === 'sm' ? 'h-8 px-2.5 text-xs gap-1.5 rounded-lg' : 'h-9 px-3.5 text-sm gap-2 rounded-xl',
)
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    :class="[
      'inline-flex items-center justify-center font-medium transition-colors select-none cursor-pointer',
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
      'disabled:opacity-50 disabled:cursor-not-allowed',
      variantClasses,
      sizeClasses,
    ]"
  >
    <slot />
  </button>
</template>
