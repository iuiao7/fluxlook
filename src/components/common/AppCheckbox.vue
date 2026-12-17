<script lang="ts">
/**
 * Accessible themed checkbox built on shadcn-vue `Checkbox`.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { Checkbox } from '@/components/ui/checkbox'

defineProps<{
  /** Controlled checked state. */
  modelValue: boolean
  /** Label displayed beside the checkbox. */
  label: string
  /** Optional `data-testid` forwarded onto the checkbox button. */
  testId?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()
</script>

<template>
  <label class="inline-flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
    <Checkbox
      :model-value="modelValue"
      :data-testid="testId"
      @update:model-value="(val) => emit('update:modelValue', val === true)"
    />
    <span>{{ label }}</span>
  </label>
</template>
