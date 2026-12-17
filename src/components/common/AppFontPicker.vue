<script lang="ts">
/**
 * Curated font selector dropdown built on shadcn-vue `Select` with live font preview
 * and a revealable custom CSS `font-family` input when `Custom` is selected.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useI18n } from '@/composables/useI18n'
import { FONT_PRESETS, NAMED_FONT_OPTIONS } from '@/utils/fonts'

const CUSTOM_SENTINEL = '__custom__'

const props = withDefaults(
  defineProps<{
    /** Stored font preset ID, named font, or custom CSS font-family string. */
    modelValue: string
    /** Whether to include the `system` default option (enabled for UI font, omitted for content font). */
    includeSystem?: boolean
    /** Optional `data-testid` forwarded onto the Select trigger. */
    selectTestId?: string
    /** Optional `data-testid` forwarded onto the custom text input. */
    inputTestId?: string
  }>(),
  {
    includeSystem: false,
    selectTestId: undefined,
    inputTestId: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const { t } = useI18n()

const presetOptions = computed(() => {
  const base = [
    ...(props.includeSystem
      ? [{ value: 'system', label: t('reader.fontSystem'), previewCss: FONT_PRESETS.system }]
      : []),
    { value: 'sans', label: t('reader.fontSans'), previewCss: FONT_PRESETS.sans },
    { value: 'serif', label: t('reader.fontSerif'), previewCss: FONT_PRESETS.serif },
    { value: 'mono', label: t('reader.fontMono'), previewCss: FONT_PRESETS.mono },
  ]
  return [...base, ...NAMED_FONT_OPTIONS]
})

const presetValueSet = computed(() => new Set(presetOptions.value.map((opt) => opt.value)))
const isKnownPreset = computed(() => presetValueSet.value.has(props.modelValue))

const customActive = ref(!isKnownPreset.value)
const customDraft = ref(isKnownPreset.value ? '' : props.modelValue)

watch(
  () => props.modelValue,
  (next) => {
    if (!presetValueSet.value.has(next)) {
      customActive.value = true
      customDraft.value = next
    } else if (customActive.value && next !== '') {
      // External reset or preset switch exits custom mode
      customActive.value = false
    }
  },
)

const selectValue = computed(() => (customActive.value ? CUSTOM_SENTINEL : props.modelValue))

function handleSelectChange(next: unknown): void {
  if (typeof next !== 'string') return
  if (next === CUSTOM_SENTINEL) {
    customActive.value = true
    if (customDraft.value.trim()) {
      emit('update:modelValue', customDraft.value)
    }
    return
  }
  customActive.value = false
  emit('update:modelValue', next)
}

function handleCustomInput(next: string | number): void {
  const str = String(next)
  customDraft.value = str
  emit('update:modelValue', str)
}
</script>

<template>
  <div class="space-y-2">
    <Select :model-value="selectValue" @update:model-value="handleSelectChange">
      <SelectTrigger :data-testid="selectTestId" class="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        <SelectItem
          v-for="opt in presetOptions"
          :key="opt.value"
          :value="opt.value"
          :style="{ fontFamily: opt.previewCss }"
        >
          {{ opt.label }}
        </SelectItem>
        <SelectSeparator />
        <SelectItem :value="CUSTOM_SENTINEL">
          {{ t('reader.fontCustom') }}
        </SelectItem>
      </SelectContent>
    </Select>

    <Input
      v-if="customActive"
      :model-value="customDraft"
      :data-testid="inputTestId"
      type="text"
      :placeholder="t('reader.customFontPlaceholder')"
      @update:model-value="handleCustomInput"
    />
  </div>
</template>
