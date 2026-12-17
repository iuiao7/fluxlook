<script lang="ts">
/**
 * Folo-inspired two-pane preferences dialog with left navigation rail and grouped
 * right-hand setting rows (appearance & accent color, typography, reading behavior,
 * customizable shortcuts, and account/backup management).
 *
 * @component
 */
export default {}
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import { XIcon } from '@lucide/vue'
import AppButton from '@/components/common/AppButton.vue'
import AppFontPicker from '@/components/common/AppFontPicker.vue'
import AppSelect from '@/components/common/AppSelect.vue'
import AppSlider from '@/components/common/AppSlider.vue'
import AppTooltip from '@/components/common/AppTooltip.vue'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { useI18n, type I18nKey } from '@/composables/useI18n'
import { useToast } from '@/composables/useToast'
import { useAuthStore } from '@/stores/auth'
import { usePreferencesStore } from '@/stores/preferences'
import type { DeduplicateMode, ShortcutAction } from '@/types'
import { GITHUB_REPO_URL } from '@/utils/appMeta'
import { isLightHexColor, normalizeHexColor } from '@/utils/color'

type SettingsTab = 'appearance' | 'typography' | 'reading' | 'shortcuts' | 'account'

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

const accentPalette = [
  '#ff5c00',
  '#3b82f6',
  '#10b981',
  '#8b5cf6',
  '#ec4899',
  '#ef4444',
  '#f59e0b',
  '#64748b',
] as const

const normalizedAccent = computed(
  () => normalizeHexColor(preferencesStore.appearance.accentColor) ?? '#ff5c00',
)
const isCustomAccent = computed(
  () => !accentPalette.includes(normalizedAccent.value as (typeof accentPalette)[number]),
)
const customAccentInput = ref(normalizedAccent.value)

watch(normalizedAccent, (nextHex) => {
  customAccentInput.value = nextHex
})

const navItems = computed<Array<{ id: SettingsTab; labelKey: I18nKey; icon: string }>>(() => [
  { id: 'appearance', labelKey: 'modal.settings.tabAppearance', icon: 'mingcute:palette-line' },
  { id: 'typography', labelKey: 'modal.settings.tabTypography', icon: 'mingcute:font-size-line' },
  { id: 'reading', labelKey: 'modal.settings.tabReading', icon: 'mingcute:book-2-line' },
  { id: 'shortcuts', labelKey: 'modal.settings.tabShortcuts', icon: 'mingcute:keyboard-line' },
  { id: 'account', labelKey: 'modal.settings.tabAccount', icon: 'mingcute:user-3-line' },
])

const activeNav = computed(
  () => navItems.value.find((item) => item.id === activeTab.value) ?? navItems.value[0]!,
)

const dedupOptions = computed(() => [
  { value: 'none', label: t('modal.settings.dedupNone') },
  { value: 'hash', label: t('modal.settings.dedupHash') },
  { value: 'title', label: t('modal.settings.dedupTitle') },
  { value: 'url', label: t('modal.settings.dedupUrl') },
])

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

function handleOpenChange(nextOpen: boolean): void {
  if (!nextOpen) {
    emit('close')
  }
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
  link.download = 'fluxlook-settings.json'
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

function handleColorPickerInput(event: Event): void {
  const nextHex = normalizeHexColor((event.target as HTMLInputElement).value)
  if (nextHex) {
    preferencesStore.appearance.accentColor = nextHex
  }
}

function handleAccentHexInput(rawValue: string | number): void {
  const text = String(rawValue)
  customAccentInput.value = text
  const fullHex = normalizeHexColor(text, false)
  if (fullHex) {
    preferencesStore.appearance.accentColor = fullHex
  }
}

function commitAccentHexInput(): void {
  const nextHex = normalizeHexColor(customAccentInput.value, true)
  if (nextHex) {
    preferencesStore.appearance.accentColor = nextHex
    customAccentInput.value = nextHex
  } else {
    customAccentInput.value = normalizedAccent.value
  }
}
</script>

<template>
  <Dialog :open="open" @update:open="handleOpenChange">
    <DialogContent
      :show-close-button="false"
      class="sm:max-w-4xl w-[calc(100vw-2rem)] h-[min(640px,85vh)] p-0 gap-0 overflow-hidden flex flex-col sm:flex-row bg-background"
    >
      <DialogDescription class="sr-only">{{ t('modal.settings.title') }}</DialogDescription>

      <!-- Left Navigation Rail -->
      <aside class="w-full sm:w-52 shrink-0 bg-muted/45 border-b sm:border-b-0 sm:border-r border-border flex flex-col">
        <div class="h-14 px-4 flex items-center gap-2.5 shrink-0">
          <div class="w-7 h-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-xs shrink-0">
            <Icon icon="mingcute:rss-2-line" class="w-4 h-4" />
          </div>
          <span class="text-sm font-semibold tracking-tight text-foreground">{{ t('app.name') }}</span>
        </div>

        <nav class="px-2.5 pb-2.5 sm:py-1 flex sm:flex-col gap-0.5 overflow-x-auto sm:overflow-y-auto flex-1">
          <button
            v-for="item in navItems"
            :key="item.id"
            type="button"
            :data-testid="`settings-tab-${item.id}`"
            :class="[
              'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm whitespace-nowrap transition-colors cursor-pointer select-none',
              activeTab === item.id
                ? 'bg-accent text-foreground font-medium'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            ]"
            @click="activeTab = item.id"
          >
            <Icon
              :icon="item.icon"
              :class="['w-4 h-4 shrink-0', activeTab === item.id ? 'text-primary' : 'text-muted-foreground']"
            />
            <span>{{ t(item.labelKey) }}</span>
          </button>
        </nav>

        <div class="hidden sm:flex px-4 py-3 border-t border-border/60 items-center justify-between text-xs text-muted-foreground shrink-0">
          <span>FluxLook</span>
          <Badge v-if="authStore.isDemoMode" variant="secondary" class="text-[10px] px-1.5 py-0 h-4">
            {{ t('sidebar.demoBadge') }}
          </Badge>
        </div>
      </aside>

      <!-- Right Content Area -->
      <section class="flex-1 min-w-0 min-h-0 flex flex-col bg-background">
        <header class="h-14 px-6 border-b border-border flex items-center justify-between shrink-0">
          <div class="flex items-center gap-2.5">
            <Icon :icon="activeNav.icon" class="w-4.5 h-4.5 text-muted-foreground" />
            <DialogTitle class="text-base font-semibold tracking-tight text-foreground">
              {{ t(activeNav.labelKey) }}
            </DialogTitle>
          </div>
          <DialogClose as-child>
            <Button variant="ghost" size="icon-sm" class="text-muted-foreground hover:text-foreground" aria-label="Close">
              <XIcon class="w-4 h-4" />
            </Button>
          </DialogClose>
        </header>

        <div class="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <!-- Appearance Section -->
          <template v-if="activeTab === 'appearance'">
            <div class="space-y-1">
              <p class="text-xs font-medium text-muted-foreground mb-2">{{ t('modal.settings.sectionGeneral') }}</p>

              <!-- Theme -->
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground">{{ t('modal.settings.theme') }}</p>
                  <p class="text-xs text-muted-foreground">{{ t('modal.settings.themeDesc') }}</p>
                </div>
                <div class="inline-flex p-1 rounded-lg bg-muted border border-border/60 shrink-0">
                  <button
                    v-for="mode in (
                      [
                        { id: 'system', label: t('modal.settings.themeSystem'), icon: 'mingcute:computer-line' },
                        { id: 'light', label: t('modal.settings.themeLight'), icon: 'mingcute:sun-line' },
                        { id: 'dark', label: t('modal.settings.themeDark'), icon: 'mingcute:moon-line' },
                      ] as const
                    )"
                    :key="mode.id"
                    type="button"
                    :class="[
                      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs transition-all cursor-pointer',
                      preferencesStore.theme === mode.id
                        ? 'bg-background text-foreground font-medium shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    ]"
                    @click="preferencesStore.theme = mode.id"
                  >
                    <Icon :icon="mode.icon" class="w-3.5 h-3.5" />
                    <span>{{ mode.label }}</span>
                  </button>
                </div>
              </div>

              <!-- Accent Color -->
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground">{{ t('modal.settings.accentColor') }}</p>
                  <p class="text-xs text-muted-foreground">{{ t('modal.settings.accentColorDesc') }}</p>
                </div>
                <div class="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    v-for="hex in accentPalette"
                    :key="hex"
                    type="button"
                    :aria-label="hex"
                    :style="{ backgroundColor: hex }"
                    :class="[
                      'w-6 h-6 rounded-full flex items-center justify-center transition-transform cursor-pointer hover:scale-105',
                      normalizedAccent === hex
                        ? 'ring-2 ring-offset-2 ring-offset-background ring-foreground/40 scale-105'
                        : '',
                    ]"
                    @click="preferencesStore.appearance.accentColor = hex"
                  >
                    <Icon
                      v-if="normalizedAccent === hex"
                      icon="mingcute:check-line"
                      class="w-3.5 h-3.5 text-white"
                    />
                  </button>

                  <!-- Custom Color Picker Swatch -->
                  <AppTooltip :content="t('modal.settings.accentColorCustom')">
                    <label
                      :aria-label="t('modal.settings.accentColorCustom')"
                      :style="
                        isCustomAccent
                          ? { backgroundColor: normalizedAccent }
                          : {
                              background:
                                'conic-gradient(from 90deg, #ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ec4899, #ef4444)',
                            }
                      "
                      :class="[
                        'relative w-6 h-6 rounded-full flex items-center justify-center transition-transform cursor-pointer hover:scale-105 overflow-hidden border border-border/70',
                        isCustomAccent
                          ? 'ring-2 ring-offset-2 ring-offset-background ring-foreground/40 scale-105'
                          : '',
                      ]"
                    >
                      <Icon
                        v-if="isCustomAccent"
                        icon="mingcute:check-line"
                        :class="[
                          'w-3.5 h-3.5 pointer-events-none',
                          isLightHexColor(normalizedAccent) ? 'text-zinc-900' : 'text-white',
                        ]"
                      />
                      <span
                        v-else
                        class="w-2.5 h-2.5 rounded-full bg-background/90 pointer-events-none shadow-2xs"
                      />
                      <input
                        data-testid="accent-color-picker"
                        type="color"
                        :value="normalizedAccent"
                        :aria-label="t('modal.settings.accentColorCustom')"
                        class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        @input="handleColorPickerInput"
                      />
                    </label>
                  </AppTooltip>

                  <!-- Manual Hex Input -->
                  <input
                    data-testid="accent-color-input"
                    type="text"
                    maxlength="7"
                    placeholder="#ff5c00"
                    :aria-label="t('modal.settings.accentColorCustom')"
                    :value="customAccentInput"
                    class="w-24 h-7 px-2 font-mono text-xs uppercase rounded-md bg-background border border-input focus:outline-none focus:border-ring"
                    @input="handleAccentHexInput(($event.target as HTMLInputElement).value)"
                    @blur="commitAccentHexInput"
                    @keydown.enter="commitAccentHexInput"
                  />
                </div>
              </div>

              <!-- Language -->
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground">{{ t('modal.settings.language') }}</p>
                  <p class="text-xs text-muted-foreground">{{ t('modal.settings.languageDesc') }}</p>
                </div>
                <div class="inline-flex p-1 rounded-lg bg-muted border border-border/60 shrink-0">
                  <button
                    type="button"
                    :class="[
                      'px-3 py-1 rounded-md text-xs transition-all cursor-pointer',
                      locale === 'zh-CN'
                        ? 'bg-background text-foreground font-medium shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    ]"
                    @click="setLocale('zh-CN')"
                  >
                    简体中文
                  </button>
                  <button
                    type="button"
                    :class="[
                      'px-3 py-1 rounded-md text-xs transition-all cursor-pointer',
                      locale === 'en-US'
                        ? 'bg-background text-foreground font-medium shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    ]"
                    @click="setLocale('en-US')"
                  >
                    English
                  </button>
                </div>
              </div>
            </div>

            <div class="pt-4 border-t border-border space-y-1">
              <p class="text-xs font-medium text-muted-foreground mb-2">{{ t('modal.settings.sectionFont') }}</p>

              <!-- UI Font Size -->
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-3">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground">{{ t('modal.settings.uiFontSize') }}</p>
                  <p class="text-xs text-muted-foreground">{{ t('modal.settings.uiFontSizeDesc') }}</p>
                </div>
                <div class="flex items-center gap-3 w-full sm:w-56 shrink-0">
                  <div class="flex-1">
                    <AppSlider
                      v-model="preferencesStore.appearance.uiFontSize"
                      :min="12"
                      :max="18"
                      :step="1"
                      test-id="ui-font-size-slider"
                    />
                  </div>
                  <span class="w-10 text-right text-xs tabular-nums text-muted-foreground">
                    {{ preferencesStore.appearance.uiFontSize }}px
                  </span>
                </div>
              </div>

              <!-- UI Font Family -->
              <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-4 py-3">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground">{{ t('modal.settings.uiFontFamily') }}</p>
                  <p class="text-xs text-muted-foreground">{{ t('modal.settings.uiFontFamilyDesc') }}</p>
                </div>
                <div class="w-full sm:w-56 shrink-0">
                  <AppFontPicker
                    v-model="preferencesStore.appearance.uiFontFamily"
                    include-system
                    select-test-id="ui-font-family-select"
                    input-test-id="ui-font-family-input"
                  />
                </div>
              </div>
            </div>
          </template>

          <!-- Typography Section -->
          <template v-else-if="activeTab === 'typography'">
            <div class="space-y-1">
              <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-4 py-3">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground">{{ t('modal.settings.contentFontFamily') }}</p>
                  <p class="text-xs text-muted-foreground">{{ t('modal.settings.contentFontFamilyDesc') }}</p>
                </div>
                <div class="w-full sm:w-56 shrink-0">
                  <AppFontPicker
                    v-model="preferencesStore.typography.fontFamily"
                    select-test-id="content-font-family-select"
                    input-test-id="content-font-family-input"
                  />
                </div>
              </div>

              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-3">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground">{{ t('reader.fontSize') }}</p>
                  <p class="text-xs text-muted-foreground">{{ t('modal.settings.fontSizeDesc') }}</p>
                </div>
                <div class="flex items-center gap-3 w-full sm:w-56 shrink-0">
                  <div class="flex-1">
                    <AppSlider
                      v-model="preferencesStore.typography.fontSize"
                      :min="14"
                      :max="22"
                      :step="1"
                      test-id="content-font-size-slider"
                    />
                  </div>
                  <span class="w-10 text-right text-xs tabular-nums text-muted-foreground">
                    {{ preferencesStore.typography.fontSize }}px
                  </span>
                </div>
              </div>

              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-3">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground">{{ t('reader.lineHeight') }}</p>
                  <p class="text-xs text-muted-foreground">{{ t('modal.settings.lineHeightDesc') }}</p>
                </div>
                <div class="flex items-center gap-3 w-full sm:w-56 shrink-0">
                  <div class="flex-1">
                    <AppSlider
                      v-model="preferencesStore.typography.lineHeight"
                      :min="1.5"
                      :max="2"
                      :step="0.05"
                      test-id="content-line-height-slider"
                    />
                  </div>
                  <span class="w-10 text-right text-xs tabular-nums text-muted-foreground">
                    {{ preferencesStore.typography.lineHeight.toFixed(2) }}
                  </span>
                </div>
              </div>

              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-3">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground">{{ t('reader.maxWidth') }}</p>
                  <p class="text-xs text-muted-foreground">{{ t('modal.settings.maxWidthDesc') }}</p>
                </div>
                <div class="flex items-center gap-3 w-full sm:w-56 shrink-0">
                  <div class="flex-1">
                    <AppSlider
                      v-model="preferencesStore.typography.maxWidth"
                      :min="56"
                      :max="80"
                      :step="2"
                      test-id="content-max-width-slider"
                    />
                  </div>
                  <span class="w-10 text-right text-xs tabular-nums text-muted-foreground">
                    {{ preferencesStore.typography.maxWidth }}ch
                  </span>
                </div>
              </div>

              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 pt-4 border-t border-border">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground">{{ t('reader.titleAlign') }}</p>
                  <p class="text-xs text-muted-foreground">{{ t('modal.settings.titleAlignDesc') }}</p>
                </div>
                <div class="inline-flex p-1 rounded-lg bg-muted border border-border/60 shrink-0">
                  <button
                    type="button"
                    :class="[
                      'px-3 py-1 rounded-md text-xs transition-all cursor-pointer',
                      preferencesStore.typography.titleAlign === 'left'
                        ? 'bg-background text-foreground font-medium shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    ]"
                    @click="preferencesStore.typography.titleAlign = 'left'"
                  >
                    {{ t('reader.alignLeft') }}
                  </button>
                  <button
                    type="button"
                    :class="[
                      'px-3 py-1 rounded-md text-xs transition-all cursor-pointer',
                      preferencesStore.typography.titleAlign === 'center'
                        ? 'bg-background text-foreground font-medium shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    ]"
                    @click="preferencesStore.typography.titleAlign = 'center'"
                  >
                    {{ t('reader.alignCenter') }}
                  </button>
                </div>
              </div>
            </div>
          </template>

          <!-- Reading Behavior Section -->
          <template v-else-if="activeTab === 'reading'">
            <div class="space-y-1">
              <p class="text-xs font-medium text-muted-foreground mb-2">{{ t('modal.settings.sectionBehavior') }}</p>

              <label class="flex items-center justify-between gap-6 py-3 cursor-pointer">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground">{{ t('modal.settings.autoMarkRead') }}</p>
                  <p class="text-xs text-muted-foreground">{{ t('modal.settings.autoMarkReadDesc') }}</p>
                </div>
                <Switch
                  :model-value="preferencesStore.reading.autoMarkReadOnScroll"
                  data-testid="auto-mark-read-scroll-toggle"
                  @update:model-value="(val) => (preferencesStore.reading.autoMarkReadOnScroll = Boolean(val))"
                />
              </label>

              <label class="flex items-center justify-between gap-6 py-3 cursor-pointer">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground">{{ t('modal.settings.autoMarkReadOnHover') }}</p>
                  <p class="text-xs text-muted-foreground">{{ t('modal.settings.autoMarkReadOnHoverDesc') }}</p>
                </div>
                <Switch
                  :model-value="preferencesStore.reading.autoMarkReadOnHover"
                  data-testid="auto-mark-read-hover-toggle"
                  @update:model-value="(val) => (preferencesStore.reading.autoMarkReadOnHover = Boolean(val))"
                />
              </label>

              <label class="flex items-center justify-between gap-6 py-3 cursor-pointer">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground">{{ t('modal.settings.openNewTab') }}</p>
                  <p class="text-xs text-muted-foreground">{{ t('modal.settings.openNewTabDesc') }}</p>
                </div>
                <Switch
                  :model-value="preferencesStore.reading.openOriginalInNewTab"
                  data-testid="open-new-tab-toggle"
                  @update:model-value="(val) => (preferencesStore.reading.openOriginalInNewTab = Boolean(val))"
                />
              </label>

              <label class="flex items-center justify-between gap-6 py-3 cursor-pointer">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground">{{ t('modal.subscribe.crawler') }}</p>
                  <p class="text-xs text-muted-foreground">{{ t('modal.settings.crawlerDesc') }}</p>
                </div>
                <Switch
                  :model-value="preferencesStore.reading.defaultFetchFullText"
                  data-testid="default-fetch-fulltext-toggle"
                  @update:model-value="(val) => (preferencesStore.reading.defaultFetchFullText = Boolean(val))"
                />
              </label>

              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-3 pt-4 border-t border-border">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground">{{ t('modal.settings.dedup') }}</p>
                  <p class="text-xs text-muted-foreground">{{ t('modal.settings.dedupDesc') }}</p>
                </div>
                <div class="w-full sm:w-44 shrink-0">
                  <AppSelect
                    :model-value="preferencesStore.reading.deduplicateMode"
                    :options="dedupOptions"
                    test-id="dedup-mode-select"
                    @update:model-value="(val) => (preferencesStore.reading.deduplicateMode = val as DeduplicateMode)"
                  />
                </div>
              </div>
            </div>
          </template>

          <!-- Shortcuts Section -->
          <template v-else-if="activeTab === 'shortcuts'">
            <div class="space-y-4">
              <p
                v-if="shortcutConflict"
                data-testid="shortcut-conflict"
                class="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-lg"
              >
                {{ shortcutConflict }}
              </p>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div
                  v-for="(label, action) in shortcutLabels"
                  :key="action"
                  class="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-muted/45 border border-border text-sm"
                >
                  <span>{{ label }}</span>
                  <input
                    :data-testid="`shortcut-input-${action}`"
                    :value="preferencesStore.shortcuts[action]"
                    maxlength="1"
                    class="w-9 h-7 text-center font-mono text-xs rounded-md bg-background border border-input focus:outline-none focus:border-ring"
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
          </template>

          <!-- Account & Data Section -->
          <template v-else>
            <div class="space-y-5">
              <div class="p-4 rounded-xl bg-muted/45 border border-border space-y-1">
                <p class="text-sm font-semibold text-foreground">
                  {{ authStore.user?.username ?? 'Guest' }}
                </p>
                <p class="text-xs text-muted-foreground">
                  {{ authStore.credentials?.serverUrl }} · Miniflux {{ authStore.serverVersion || 'v1' }}
                </p>
              </div>

              <div class="p-4 rounded-xl bg-muted/45 border border-border flex items-center justify-between gap-3">
                <div class="min-w-0 space-y-0.5">
                  <p class="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <Icon icon="mingcute:github-line" class="w-4 h-4 shrink-0" />
                    <span>{{ t('app.openSourceTitle') }}</span>
                  </p>
                  <a
                    :href="GITHUB_REPO_URL"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="settings-github-link"
                    class="block text-xs text-primary hover:underline truncate"
                  >
                    {{ GITHUB_REPO_URL }}
                  </a>
                </div>
                <a
                  :href="GITHUB_REPO_URL"
                  target="_blank"
                  rel="noopener noreferrer"
                  :class="[
                    buttonVariants({ variant: 'outline', size: 'xs' }),
                    'shrink-0 gap-1',
                  ]"
                >
                  <span>GitHub</span>
                  <Icon icon="mingcute:external-link-line" class="w-3.5 h-3.5" />
                </a>
              </div>

              <div class="flex flex-wrap items-center gap-2.5">
                <AppButton size="sm" @click="handleExportJson">
                  {{ t('modal.settings.exportJson') }}
                </AppButton>
                <label class="inline-flex items-center px-3 h-7 rounded-md border border-border bg-background text-xs font-medium hover:bg-accent cursor-pointer shadow-2xs transition-colors">
                  <span>{{ t('modal.settings.importJson') }}</span>
                  <input type="file" accept=".json" class="hidden" @change="handleImportJson" />
                </label>
              </div>

              <div class="pt-4 border-t border-border flex justify-end">
                <AppButton variant="danger" size="sm" @click="handleLogout">
                  {{ t('modal.settings.logout') }}
                </AppButton>
              </div>
            </div>
          </template>
        </div>
      </section>
    </DialogContent>
  </Dialog>
</template>
