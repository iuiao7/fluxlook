<script lang="ts">
/**
 * Accessible dropdown selector built on shadcn-vue `Select`.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export interface SelectOption {
  value: string | number
  label: string
}

defineProps<{
  /** Currently selected option value. */
  modelValue: string | number
  /** Available choices rendered in the menu. */
  options: SelectOption[]
  /** Placeholder when no matching option is active. */
  placeholder?: string
  /** Optional `data-testid` forwarded onto the trigger button. */
  testId?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string | number]
}>()
</script>

<template>
  <Select
    :model-value="modelValue"
    @update:model-value="(val) => val !== null && val !== undefined && emit('update:modelValue', val as string | number)"
  >
    <SelectTrigger :data-testid="testId" class="w-full">
      <SelectValue :placeholder="placeholder" />
    </SelectTrigger>
    <SelectContent position="popper">
      <SelectItem
        v-for="opt in options"
        :key="String(opt.value)"
        :value="opt.value"
      >
        {{ opt.label }}
      </SelectItem>
    </SelectContent>
  </Select>
</template>
