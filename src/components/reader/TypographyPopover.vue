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
import AppPopover from '@/components/common/AppPopover.vue'
import { useI18n } from '@/composables/useI18n'
import { usePreferencesStore } from '@/stores/preferences'

const preferencesStore = usePreferencesStore()
const { t } = useI18n()
</script>

<template>
  <AppPopover align="right" width-class="w-72">
    <template #trigger>
      <button
        type="button"
        class="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
        :title="t('reader.typography')"
      >
        <Icon icon="mingcute:font-size-line" class="w-4 h-4" />
      </button>
    </template>

    <div class="space-y-3.5 text-xs">
      <div class="space-y-1.5">
        <p class="font-medium text-[var(--text-secondary)]">{{ t('reader.typography') }}</p>
        <div class="grid grid-cols-3 gap-1">
          <button
            v-for="font in (
              [
                { id: 'sans', label: t('reader.fontSans') },
                { id: 'serif', label: t('reader.fontSerif') },
                { id: 'mono', label: t('reader.fontMono') },
              ] as const
            )"
            :key="font.id"
            type="button"
            :class="[
              'py-1.5 px-1 rounded-lg border text-center cursor-pointer',
              preferencesStore.typography.fontFamily === font.id
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                : 'border-[var(--border-hairline)] text-[var(--text-secondary)]',
            ]"
            @click="preferencesStore.typography.fontFamily = font.id"
          >
            {{ font.label }}
          </button>
        </div>
        <input
          v-model="preferencesStore.typography.fontFamily"
          type="text"
          :placeholder="t('reader.customFontPlaceholder')"
          class="w-full h-7 px-2 text-[11px] rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] focus:outline-none focus:border-[var(--accent)]"
        />
      </div>

      <label class="block space-y-1">
        <div class="flex justify-between text-[var(--text-secondary)]">
          <span>{{ t('reader.fontSize') }}</span>
          <span class="tabular-nums">{{ preferencesStore.typography.fontSize }}px</span>
        </div>
        <input
          v-model.number="preferencesStore.typography.fontSize"
          type="range"
          min="14"
          max="22"
          step="1"
          class="w-full accent-[var(--accent)]"
        />
      </label>

      <label class="block space-y-1">
        <div class="flex justify-between text-[var(--text-secondary)]">
          <span>{{ t('reader.lineHeight') }}</span>
          <span class="tabular-nums">{{ preferencesStore.typography.lineHeight.toFixed(2) }}</span>
        </div>
        <input
          v-model.number="preferencesStore.typography.lineHeight"
          type="range"
          min="1.5"
          max="2"
          step="0.05"
          class="w-full accent-[var(--accent)]"
        />
      </label>

      <label class="block space-y-1">
        <div class="flex justify-between text-[var(--text-secondary)]">
          <span>{{ t('reader.maxWidth') }}</span>
          <span class="tabular-nums">{{ preferencesStore.typography.maxWidth }}ch</span>
        </div>
        <input
          v-model.number="preferencesStore.typography.maxWidth"
          type="range"
          min="56"
          max="80"
          step="2"
          class="w-full accent-[var(--accent)]"
        />
      </label>

      <div class="flex items-center justify-between pt-1 border-t border-[var(--border-hairline)]">
        <span class="text-[var(--text-secondary)]">{{ t('reader.titleAlign') }}</span>
        <div class="inline-flex rounded-lg border border-[var(--border-hairline)] overflow-hidden">
          <button
            type="button"
            :class="[
              'px-2.5 py-1 cursor-pointer',
              preferencesStore.typography.titleAlign === 'left'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                : 'text-[var(--text-secondary)]',
            ]"
            @click="preferencesStore.typography.titleAlign = 'left'"
          >
            {{ t('reader.alignLeft') }}
          </button>
          <button
            type="button"
            :class="[
              'px-2.5 py-1 cursor-pointer',
              preferencesStore.typography.titleAlign === 'center'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                : 'text-[var(--text-secondary)]',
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
