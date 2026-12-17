<script lang="ts">
/**
 * Accessible boolean switch built on shadcn-vue `Switch`.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { Switch } from '@/components/ui/switch'

defineProps<{
  /** Current boolean state of the switch. */
  modelValue: boolean
  /** Primary setting label displayed on the left. */
  label: string
  /** Optional `data-testid` forwarded onto the switch root button. */
  testId?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()
</script>

<template>
  <label class="flex items-center justify-between gap-3 py-1.5 cursor-pointer select-none">
    <span class="text-sm text-foreground">{{ label }}</span>
    <Switch
      :model-value="modelValue"
      :data-testid="testId"
      @update:model-value="(val) => emit('update:modelValue', Boolean(val))"
    />
  </label>
</template>
