<script lang="ts">
/**
 * Centered calm empty-state placeholder with icon, headline, description, and optional action slot.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { Icon } from '@iconify/vue'

withDefaults(
  defineProps<{
    /** MingCute icon name. */
    icon?: string
    /** Primary empty-state title. */
    title: string
    /** Supporting explanation text. */
    description?: string
  }>(),
  {
    icon: 'mingcute:inbox-2-line',
    description: '',
  },
)
</script>

<template>
  <div class="flex flex-col items-center justify-center text-center px-6 py-14 h-full select-none">
    <div
      class="w-12 h-12 rounded-2xl bg-muted border border-border flex items-center justify-center text-muted-foreground mb-4 shadow-2xs"
    >
      <Icon :icon="icon" class="w-6 h-6" />
    </div>
    <p class="text-base font-semibold text-foreground">{{ title }}</p>
    <p v-if="description" class="mt-1.5 text-sm text-muted-foreground max-w-xs leading-relaxed">
      {{ description }}
    </p>
    <div v-if="$slots.action" class="mt-4">
      <slot name="action" />
    </div>
  </div>
</template>
