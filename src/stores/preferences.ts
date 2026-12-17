import { reactive, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import type {
  AppearancePreferences,
  ReaderPreferences,
  ReadingPreferences,
  ShortcutAction,
  ShortcutMap,
  ThemePreference,
  TypographyPreferences,
} from '@/types'
import { sanitizeCategoryOrder } from '@/utils/categoryOrder'
import { normalizeHexColor } from '@/utils/color'
import { readStorage, writeStorage } from '@/utils/storage'

const PREFERENCES_STORAGE_KEY = 'fluxlook:preferences'

/** Default keyboard shortcut mapping mirroring ReactFlux / classic RSS readers. */
export const DEFAULT_SHORTCUTS: ShortcutMap = {
  nextEntry: 'j',
  prevEntry: 'k',
  toggleRead: 'm',
  toggleStar: 's',
  fetchFullText: 'f',
  openOriginal: 'v',
  refresh: 'r',
  focusSearch: '/',
  toggleSidebar: '[',
  showHelp: '?',
}

function createDefaultPreferences(): ReaderPreferences {
  return {
    theme: 'system',
    appearance: {
      uiFontSize: 14,
      uiFontFamily: 'system',
      accentColor: '#ff5c00',
    },
    sidebarCollapsed: false,
    sidebarWidth: 256,
    streamWidth: 360,
    typography: {
      fontFamily: 'sans',
      fontSize: 16,
      lineHeight: 1.72,
      maxWidth: 68,
      titleAlign: 'left',
    },
    reading: {
      autoMarkReadOnScroll: false,
      autoMarkReadOnHover: false,
      deduplicateMode: 'none',
      openOriginalInNewTab: true,
      defaultFetchFullText: false,
      direction: 'desc',
    },
    shortcuts: { ...DEFAULT_SHORTCUTS },
    categoryOrder: [],
  }
}

/**
 * Pinia store persisting UI theme, global font appearance, pane dimensions,
 * content typography, reading behaviors, and customizable keyboard shortcuts.
 */
export const usePreferencesStore = defineStore('preferences', () => {
  const defaults = createDefaultPreferences()
  const persisted =
    typeof window !== 'undefined'
      ? readStorage<Partial<ReaderPreferences>>(localStorage, PREFERENCES_STORAGE_KEY, {})
      : {}

  const theme = ref<ThemePreference>(persisted.theme ?? defaults.theme)
  const appearance = reactive<AppearancePreferences>({
    ...defaults.appearance,
    ...(persisted.appearance ?? {}),
    accentColor:
      typeof persisted.appearance?.accentColor === 'string'
        ? (normalizeHexColor(persisted.appearance.accentColor) ?? defaults.appearance.accentColor)
        : defaults.appearance.accentColor,
  })
  const sidebarCollapsed = ref<boolean>(persisted.sidebarCollapsed ?? defaults.sidebarCollapsed)
  const sidebarWidth = ref<number>(persisted.sidebarWidth ?? defaults.sidebarWidth)
  const streamWidth = ref<number>(persisted.streamWidth ?? defaults.streamWidth)

  const typography = reactive<TypographyPreferences>({
    ...defaults.typography,
    ...(persisted.typography ?? {}),
  })
  const reading = reactive<ReadingPreferences>({
    ...defaults.reading,
    ...(persisted.reading ?? {}),
  })
  const shortcuts = reactive<ShortcutMap>({
    ...defaults.shortcuts,
    ...(persisted.shortcuts ?? {}),
  })
  const categoryOrder = ref<number[]>(
    sanitizeCategoryOrder(
      Array.isArray(persisted.categoryOrder) ? persisted.categoryOrder : defaults.categoryOrder,
    ),
  )

  function snapshot(): ReaderPreferences {
    return {
      theme: theme.value,
      appearance: { ...appearance },
      sidebarCollapsed: sidebarCollapsed.value,
      sidebarWidth: sidebarWidth.value,
      streamWidth: streamWidth.value,
      typography: { ...typography },
      reading: { ...reading },
      shortcuts: { ...shortcuts },
      categoryOrder: [...categoryOrder.value],
    }
  }

  watch(
    snapshot,
    (next) => {
      if (typeof window !== 'undefined') {
        writeStorage(localStorage, PREFERENCES_STORAGE_KEY, next)
      }
    },
    { deep: true },
  )

  /**
   * Rebinds a single keyboard shortcut action if the target key is non-empty.
   */
  function setShortcut(action: ShortcutAction, key: string): void {
    const trimmed = key.trim()
    if (trimmed.length > 0) {
      shortcuts[action] = trimmed
    }
  }

  /**
   * Restores all keyboard shortcuts to their built-in defaults.
   */
  function resetShortcuts(): void {
    Object.assign(shortcuts, DEFAULT_SHORTCUTS)
  }

  /**
   * Persists a custom category display order locally (and into JSON backups).
   */
  function setCategoryOrder(ids: number[]): void {
    categoryOrder.value = sanitizeCategoryOrder(ids)
  }

  /**
   * Removes a deleted category ID from the locally saved order if present.
   */
  function removeCategoryFromOrder(categoryId: number): void {
    if (!categoryOrder.value.includes(categoryId)) return
    categoryOrder.value = categoryOrder.value.filter((id) => id !== categoryId)
  }

  /**
   * Clears the custom category order so categories fall back to server order.
   */
  function resetCategoryOrder(): void {
    categoryOrder.value = []
  }

  /**
   * Serializes all preferences as formatted JSON for backup export.
   */
  function exportSettingsJson(): string {
    return JSON.stringify(snapshot(), null, 2)
  }

  /**
   * Validates and applies a JSON backup payload exported by `exportSettingsJson`.
   *
   * @param raw - Raw JSON text.
   * @returns `true` if parsed and applied, `false` when malformed.
   */
  function importSettingsJson(raw: string): boolean {
    try {
      const parsed = JSON.parse(raw) as Partial<ReaderPreferences>
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false

      if (parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system') {
        theme.value = parsed.theme
      }
      if (parsed.appearance && typeof parsed.appearance === 'object') {
        if (
          typeof parsed.appearance.uiFontSize === 'number' &&
          Number.isFinite(parsed.appearance.uiFontSize)
        ) {
          appearance.uiFontSize = Math.min(18, Math.max(12, parsed.appearance.uiFontSize))
        }
        if (typeof parsed.appearance.uiFontFamily === 'string') {
          appearance.uiFontFamily = parsed.appearance.uiFontFamily
        }
        if (typeof parsed.appearance.accentColor === 'string') {
          const normalizedAccent = normalizeHexColor(parsed.appearance.accentColor)
          if (normalizedAccent) {
            appearance.accentColor = normalizedAccent
          }
        }
      }
      if (typeof parsed.sidebarCollapsed === 'boolean') {
        sidebarCollapsed.value = parsed.sidebarCollapsed
      }
      if (typeof parsed.sidebarWidth === 'number') {
        sidebarWidth.value = Math.min(360, Math.max(200, parsed.sidebarWidth))
      }
      if (typeof parsed.streamWidth === 'number') {
        streamWidth.value = Math.min(520, Math.max(280, parsed.streamWidth))
      }
      if (parsed.typography && typeof parsed.typography === 'object') {
        Object.assign(typography, parsed.typography)
      }
      if (parsed.reading && typeof parsed.reading === 'object') {
        Object.assign(reading, parsed.reading)
      }
      if (parsed.shortcuts && typeof parsed.shortcuts === 'object') {
        Object.assign(shortcuts, parsed.shortcuts)
      }
      if (Array.isArray(parsed.categoryOrder)) {
        categoryOrder.value = sanitizeCategoryOrder(parsed.categoryOrder)
      }
      return true
    } catch {
      return false
    }
  }

  return {
    theme,
    appearance,
    sidebarCollapsed,
    sidebarWidth,
    streamWidth,
    typography,
    reading,
    shortcuts,
    categoryOrder,
    setShortcut,
    resetShortcuts,
    setCategoryOrder,
    removeCategoryFromOrder,
    resetCategoryOrder,
    exportSettingsJson,
    importSettingsJson,
  }
})
