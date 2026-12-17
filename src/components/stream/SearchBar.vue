<script lang="ts">
/**
 * Debounced search input bar supporting Miniflux full-text search syntax
 * (`"phrase"`, `OR`, `-exclude`) with quick clear and keyboard focus exposure.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps<{
  /** Active search string. */
  modelValue: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  submit: [value: string]
}>()

const { t } = useI18n()
const inputRef = ref<HTMLInputElement | null>(null)
const draft = ref(props.modelValue)

watch(
  () => props.modelValue,
  (val) => {
    draft.value = val
  },
)

function handleSubmit(): void {
  emit('update:modelValue', draft.value)
  emit('submit', draft.value)
}

function clearSearch(): void {
  draft.value = ''
  emit('update:modelValue', '')
  emit('submit', '')
}

defineExpose({
  focus: () => inputRef.value?.focus(),
})
</script>

<template>
  <form data-testid="stream-search-form" class="relative" @submit.prevent="handleSubmit">
    <Icon
      icon="mingcute:search-2-line"
      class="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
    />
    <input
      ref="inputRef"
      v-model="draft"
      data-testid="stream-search-input"
      type="search"
      :placeholder="t('stream.searchPlaceholder')"
      class="w-full h-8 pl-8 pr-7 text-xs rounded-lg bg-muted/65 border border-transparent text-foreground placeholder:text-muted-foreground focus:outline-none focus:bg-background focus:border-border focus:ring-2 focus:ring-ring/20 transition-colors"
    />
    <button
      v-if="draft"
      type="button"
      class="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
      @click="clearSearch"
    >
      <Icon icon="mingcute:close-line" class="w-3.5 h-3.5" />
    </button>
  </form>
</template>
