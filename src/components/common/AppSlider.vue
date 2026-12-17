<script lang="ts">
/**
 * Custom-styled single-value range slider built on shadcn-vue `Slider`.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { Slider } from '@/components/ui/slider'

withDefaults(
  defineProps<{
    /** Current numeric slider value. */
    modelValue: number
    /** Minimum allowed value. */
    min: number
    /** Maximum allowed value. */
    max: number
    /** Step increment. */
    step?: number
    /** Optional setting title shown above the track. */
    label?: string
    /** Formatted value readout displayed on the right. */
    displayValue?: string
    /** Optional `data-testid` forwarded onto the slider root. */
    testId?: string
  }>(),
  {
    step: 1,
    label: '',
    displayValue: '',
    testId: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

function handleValueUpdate(values: number[] | undefined): void {
  const next = values?.[0]
  if (typeof next === 'number' && Number.isFinite(next)) {
    emit('update:modelValue', next)
  }
}
</script>

<template>
  <div class="space-y-2.5">
    <div v-if="label || displayValue" class="flex items-center justify-between text-sm">
      <span class="font-medium text-foreground">{{ label }}</span>
      <span class="tabular-nums text-xs text-muted-foreground">{{ displayValue }}</span>
    </div>

    <Slider
      :model-value="[modelValue]"
      :min="min"
      :max="max"
      :step="step"
      :data-testid="testId"
      @update:model-value="handleValueUpdate"
    />
  </div>
</template>
