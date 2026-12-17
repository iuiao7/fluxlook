<script lang="ts">
/**
 * Popover panel adjusting reader typography (font family preset or custom input,
 * font size, line height, column width, and title alignment).
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import AppFontPicker from '@/components/common/AppFontPicker.vue'
import AppPopover from '@/components/common/AppPopover.vue'
import AppSlider from '@/components/common/AppSlider.vue'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/composables/useI18n'
import { usePreferencesStore } from '@/stores/preferences'

const preferencesStore = usePreferencesStore()
const { t } = useI18n()
</script>

<template>
  <AppPopover align="right" width-class="w-72" :tooltip="t('reader.typography')">
    <template #trigger>
      <Button
        variant="ghost"
        size="icon-sm"
        class="text-muted-foreground hover:text-foreground"
        :aria-label="t('reader.typography')"
      >
        <Icon icon="mingcute:font-size-line" class="w-4 h-4" />
      </Button>
    </template>

    <div class="space-y-3.5 text-xs">
      <div class="space-y-1.5">
        <p class="font-medium text-muted-foreground">{{ t('reader.typography') }}</p>
        <AppFontPicker v-model="preferencesStore.typography.fontFamily" />
      </div>

      <AppSlider
        v-model="preferencesStore.typography.fontSize"
        :min="14"
        :max="22"
        :step="1"
        :label="t('reader.fontSize')"
        :display-value="`${preferencesStore.typography.fontSize}px`"
      />

      <AppSlider
        v-model="preferencesStore.typography.lineHeight"
        :min="1.5"
        :max="2"
        :step="0.05"
        :label="t('reader.lineHeight')"
        :display-value="preferencesStore.typography.lineHeight.toFixed(2)"
      />

      <AppSlider
        v-model="preferencesStore.typography.maxWidth"
        :min="56"
        :max="80"
        :step="2"
        :label="t('reader.maxWidth')"
        :display-value="`${preferencesStore.typography.maxWidth}ch`"
      />

      <div class="flex items-center justify-between pt-2 border-t border-border">
        <span class="text-muted-foreground">{{ t('reader.titleAlign') }}</span>
        <div class="inline-flex rounded-lg border border-border overflow-hidden">
          <button
            type="button"
            :class="[
              'px-2.5 py-1 cursor-pointer transition-colors',
              preferencesStore.typography.titleAlign === 'left'
                ? 'bg-primary/10 text-primary font-medium'
                : 'text-muted-foreground hover:text-foreground',
            ]"
            @click="preferencesStore.typography.titleAlign = 'left'"
          >
            {{ t('reader.alignLeft') }}
          </button>
          <button
            type="button"
            :class="[
              'px-2.5 py-1 cursor-pointer transition-colors',
              preferencesStore.typography.titleAlign === 'center'
                ? 'bg-primary/10 text-primary font-medium'
                : 'text-muted-foreground hover:text-foreground',
            ]"
            @click="preferencesStore.typography.titleAlign = 'center'"
          >
            {{ t('reader.alignCenter') }}
          </button>
        </div>
      </div>
    </div>
  </AppPopover>
</template>
