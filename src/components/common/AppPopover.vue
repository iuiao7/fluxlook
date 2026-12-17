<script lang="ts">
/**
 * Anchored popover built on shadcn-vue `Popover` components with collision avoidance.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { ref } from 'vue'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import AppTooltip from './AppTooltip.vue'

withDefaults(
  defineProps<{
    /** Horizontal alignment relative to trigger element. */
    align?: 'left' | 'right'
    /** Popover panel width class. */
    widthClass?: string
    /** Optional hover tooltip label applied to the trigger element. */
    tooltip?: string
  }>(),
  {
    align: 'right',
    widthClass: 'w-72',
    tooltip: '',
  },
)

const open = ref(false)

function toggle(): void {
  open.value = !open.value
}

function close(): void {
  open.value = false
}

defineExpose({ open, toggle, close })
</script>

<template>
  <Popover v-model:open="open">
    <AppTooltip v-if="tooltip && !open" :content="tooltip">
      <PopoverTrigger as-child>
        <slot name="trigger" :open="open" />
      </PopoverTrigger>
    </AppTooltip>
    <PopoverTrigger v-else as-child>
      <slot name="trigger" :open="open" />
    </PopoverTrigger>
    <PopoverContent
      :align="align === 'left' ? 'start' : 'end'"
      :side-offset="8"
      :collision-padding="12"
      :class="cn('p-3.5 shadow-lg', widthClass)"
    >
      <slot :close="close" />
    </PopoverContent>
  </Popover>
</template>
