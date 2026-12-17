<script lang="ts">
/**
 * Accessible modal dialog built on shadcn-vue `Dialog` components.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

withDefaults(
  defineProps<{
    /** Controls dialog visibility. */
    open: boolean
    /** Header title text. */
    title: string
    /** Tailwind max-width class (e.g. `max-w-lg`, `sm:max-w-xl`). */
    maxWidthClass?: string
  }>(),
  {
    maxWidthClass: 'sm:max-w-lg',
  },
)

const emit = defineEmits<{
  /** Fired when user requests closing the modal. */
  close: []
}>()

function handleOpenChange(nextOpen: boolean): void {
  if (!nextOpen) {
    emit('close')
  }
}
</script>

<template>
  <Dialog :open="open" @update:open="handleOpenChange">
    <DialogContent
      :class="cn('p-0 gap-0 overflow-hidden bg-background', maxWidthClass)"
    >
      <DialogHeader class="px-5 py-4 border-b border-border">
        <DialogTitle class="text-base font-semibold tracking-tight pr-8">
          {{ title }}
        </DialogTitle>
        <DialogDescription class="sr-only">{{ title }}</DialogDescription>
      </DialogHeader>
      <div class="p-5 max-h-[78vh] overflow-y-auto">
        <slot />
      </div>
    </DialogContent>
  </Dialog>
</template>
