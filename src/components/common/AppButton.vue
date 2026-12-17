<script lang="ts">
/**
 * Reusable action button delegating to shadcn-vue `Button` across primary, secondary,
 * ghost, and danger variants.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Button, type ButtonVariants } from '@/components/ui/button'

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

const mappedVariant = computed<ButtonVariants['variant']>(() => {
  switch (props.variant) {
    case 'primary':
      return 'default'
    case 'danger':
      return 'destructive'
    case 'ghost':
      return 'ghost'
    default:
      return 'outline'
  }
})

const mappedSize = computed<ButtonVariants['size']>(() =>
  props.size === 'sm' ? 'sm' : 'default',
)
</script>

<template>
  <Button
    :type="type"
    :variant="mappedVariant"
    :size="mappedSize"
    :disabled="disabled || loading"
  >
    <slot />
  </Button>
</template>
