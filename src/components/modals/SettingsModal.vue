<script lang="ts">
/**
 * Tabbed preferences modal managing theme, language, reading behaviors,
 * customizable keyboard shortcuts with conflict detection, JSON backup import/export, and logout.
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AppButton from '@/components/common/AppButton.vue'
import AppModal from '@/components/common/AppModal.vue'
import { useI18n } from '@/composables/useI18n'
import { useToast } from '@/composables/useToast'
import { useAuthStore } from '@/stores/auth'
import { usePreferencesStore } from '@/stores/preferences'
import type { ShortcutAction } from '@/types'

type SettingsTab = 'appearance' | 'reading' | 'shortcuts' | 'account'

defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const router = useRouter()
const authStore = useAuthStore()
const preferencesStore = usePreferencesStore()
const { t, locale, setLocale } = useI18n()
const { showToast } = useToast()

const activeTab = ref<SettingsTab>('appearance')
const shortcutConflict = ref('')

const shortcutLabels: Record<ShortcutAction, string> = {
  nextEntry: '下一篇',
  prevEntry: '上一篇',
  toggleRead: '切换已读/未读',
  toggleStar: '切换星标',
  fetchFullText: '抓取原文全文',
  openOriginal: '打开原文链接',
  refresh: '刷新列表',
  focusSearch: '聚焦搜索框',
  toggleSidebar: '折叠/展开侧栏',
  showHelp: '打开快捷键面板',
}

function handleShortcutChange(action: ShortcutAction, event: Event): void {
  const input = event.target as HTMLInputElement
  const nextKey = input.value.trim()
  shortcutConflict.value = ''
  if (!nextKey) {
    input.value = preferencesStore.shortcuts[action]
    return
  }

  const duplicate = (Object.entries(preferencesStore.shortcuts) as [ShortcutAction, string][]).find(
    ([otherAction, binding]) => otherAction !== action && binding === nextKey,
  )
  if (duplicate) {
    shortcutConflict.value = `按键 "${nextKey}" 已被「${shortcutLabels[duplicate[0]]}」占用`
    input.value = preferencesStore.shortcuts[action]
    return
  }

  preferencesStore.setShortcut(action, nextKey)
}

function handleExportJson(): void {
  const json = preferencesStore.exportSettingsJson()
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'fluxbook-settings.json'
  link.click()
  URL.revokeObjectURL(url)
}

async function handleImportJson(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const text = await file.text()
  const ok = preferencesStore.importSettingsJson(text)
  showToast(ok ? 'Settings imported' : 'Invalid JSON backup', ok ? 'success' : 'error')
  input.value = ''
}

async function handleLogout(): Promise<void> {
  authStore.logout()
  emit('close')
  await router.push('/login')
}
</script>

<template>
  <AppModal :open="open" :title="t('modal.settings.title')" max-width-class="max-w-xl" @close="emit('close')">
    <div class="space-y-5 text-xs">
      <div class="flex flex-wrap gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
        <button
          type="button"
          :class="[
            'px-3 py-1.5 rounded-lg font-medium cursor-pointer',
            activeTab === 'appearance' ? 'bg-[var(--bg-canvas)] text-[var(--accent)] shadow-xs' : 'text-[var(--text-secondary)]',
          ]"
          @click="activeTab = 'appearance'"
        >
          {{ t('modal.settings.tabAppearance') }}
        </button>
        <button
          type="button"
          :class="[
            'px-3 py-1.5 rounded-lg font-medium cursor-pointer',
            activeTab === 'reading' ? 'bg-[var(--bg-canvas)] text-[var(--accent)] shadow-xs' : 'text-[var(--text-secondary)]',
          ]"
          @click="activeTab = 'reading'"
        >
          {{ t('modal.settings.tabReading') }}
        </button>
        <button
          type="button"
          data-testid="settings-tab-shortcuts"
          :class="[
            'px-3 py-1.5 rounded-lg font-medium cursor-pointer',
            activeTab === 'shortcuts' ? 'bg-[var(--bg-canvas)] text-[var(--accent)] shadow-xs' : 'text-[var(--text-secondary)]',
          ]"
          @click="activeTab = 'shortcuts'"
        >
          {{ t('modal.settings.tabShortcuts') }}
        </button>
        <button
          type="button"
          :class="[
            'px-3 py-1.5 rounded-lg font-medium cursor-pointer',
            activeTab === 'account' ? 'bg-[var(--bg-canvas)] text-[var(--accent)] shadow-xs' : 'text-[var(--text-secondary)]',
          ]"
          @click="activeTab = 'account'"
        >
          {{ t('modal.settings.tabAccount') }}
        </button>
      </div>

      <!-- Appearance Tab -->
      <div v-if="activeTab === 'appearance'" class="space-y-4">
        <div class="flex items-center justify-between">
          <span class="font-medium">{{ t('modal.settings.theme') }}</span>
          <div class="grid grid-cols-3 gap-1">
            <button
              v-for="mode in (
                [
                  { id: 'system', label: t('modal.settings.themeSystem') },
                  { id: 'light', label: t('modal.settings.themeLight') },
                  { id: 'dark', label: t('modal.settings.themeDark') },
                ] as const
              )"
              :key="mode.id"
              type="button"
              :class="[
                'px-3 py-1.5 rounded-lg border cursor-pointer',
                preferencesStore.theme === mode.id
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                  : 'border-[var(--border-hairline)] text-[var(--text-secondary)]',
              ]"
              @click="preferencesStore.theme = mode.id"
            >
              {{ mode.label }}
            </button>
          </div>
        </div>

        <div class="flex items-center justify-between">
          <span class="font-medium">{{ t('modal.settings.language') }}</span>
          <div class="grid grid-cols-2 gap-1">
            <button
              type="button"
              :class="[
                'px-3 py-1.5 rounded-lg border cursor-pointer',
                locale === 'zh-CN'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                  : 'border-[var(--border-hairline)] text-[var(--text-secondary)]',
              ]"
              @click="setLocale('zh-CN')"
            >
              简体中文
            </button>
            <button
              type="button"
              :class="[
                'px-3 py-1.5 rounded-lg border cursor-pointer',
                locale === 'en-US'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                  : 'border-[var(--border-hairline)] text-[var(--text-secondary)]',
              ]"
              @click="setLocale('en-US')"
            >
              English
            </button>
          </div>
        </div>
      </div>

      <!-- Reading Tab -->
      <div v-else-if="activeTab === 'reading'" class="space-y-3.5">
        <label class="flex items-center justify-between cursor-pointer">
          <span>{{ t('modal.settings.autoMarkRead') }}</span>
          <input
            v-model="preferencesStore.reading.autoMarkReadOnScroll"
            type="checkbox"
            class="accent-[var(--accent)]"
          />
        </label>

        <label class="flex items-center justify-between cursor-pointer">
          <span>{{ t('modal.settings.openNewTab') }}</span>
          <input
            v-model="preferencesStore.reading.openOriginalInNewTab"
            type="checkbox"
            class="accent-[var(--accent)]"
          />
        </label>

        <label class="flex items-center justify-between cursor-pointer">
          <span>{{ t('modal.subscribe.crawler') }}</span>
          <input
            v-model="preferencesStore.reading.defaultFetchFullText"
            type="checkbox"
            class="accent-[var(--accent)]"
          />
        </label>

        <div class="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)]">
          <span>{{ t('modal.settings.dedup') }}</span>
          <select
            v-model="preferencesStore.reading.deduplicateMode"
            class="h-8 px-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
          >
            <option value="none">{{ t('modal.settings.dedupNone') }}</option>
            <option value="hash">{{ t('modal.settings.dedupHash') }}</option>
            <option value="title">{{ t('modal.settings.dedupTitle') }}</option>
            <option value="url">{{ t('modal.settings.dedupUrl') }}</option>
          </select>
        </div>
      </div>

      <!-- Shortcuts Tab -->
      <div v-else-if="activeTab === 'shortcuts'" class="space-y-3">
        <p
          v-if="shortcutConflict"
          data-testid="shortcut-conflict"
          class="text-[var(--color-danger)] bg-[var(--color-danger)]/10 px-3 py-2 rounded-lg"
        >
          {{ shortcutConflict }}
        </p>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div
            v-for="(label, action) in shortcutLabels"
            :key="action"
            class="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]"
          >
            <span>{{ label }}</span>
            <input
              :data-testid="`shortcut-input-${action}`"
              :value="preferencesStore.shortcuts[action]"
              maxlength="1"
              class="w-10 h-7 text-center font-mono rounded-md bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
              @change="handleShortcutChange(action, $event)"
            />
          </div>
        </div>

        <div class="flex justify-end">
          <AppButton size="sm" @click="preferencesStore.resetShortcuts()">
            {{ t('modal.settings.resetShortcuts') }}
          </AppButton>
        </div>
      </div>

      <!-- Account & Backup Tab -->
      <div v-else class="space-y-4">
        <div class="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] space-y-1">
          <p class="font-semibold text-[var(--text-primary)]">
            {{ authStore.user?.username ?? 'Guest' }}
          </p>
          <p class="text-[var(--text-secondary)]">
            {{ authStore.credentials?.serverUrl }} · Miniflux {{ authStore.serverVersion || 'v1' }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <AppButton size="sm" @click="handleExportJson">
            {{ t('modal.settings.exportJson') }}
          </AppButton>
          <label class="inline-flex items-center px-3 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] font-medium hover:bg-[var(--bg-hover)] cursor-pointer">
            <span>{{ t('modal.settings.importJson') }}</span>
            <input type="file" accept=".json" class="hidden" @change="handleImportJson" />
          </label>
        </div>

        <div class="pt-3 border-t border-[var(--border-hairline)] flex justify-end">
          <AppButton variant="danger" size="sm" @click="handleLogout">
            {{ t('modal.settings.logout') }}
          </AppButton>
        </div>
      </div>
    </div>
  </AppModal>
</template>
