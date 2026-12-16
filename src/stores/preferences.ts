import { reactive, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import type {
  ReaderPreferences,
  ReadingPreferences,
  ScopeTarget,
  ShortcutAction,
  ShortcutMap,
  ThemePreference,
  TypographyPreferences,
  ViewMode,
} from '@/types'
import { readStorage, writeStorage } from '@/utils/storage'

const PREFERENCES_STORAGE_KEY = 'fluxbook:preferences'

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
    defaultViewMode: 'list',
    viewModeByScope: {},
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
      deduplicateMode: 'none',
      openOriginalInNewTab: true,
      defaultFetchFullText: false,
      direction: 'desc',
    },
    shortcuts: { ...DEFAULT_SHORTCUTS },
  }
}

/** Computes a deterministic key representing a `ScopeTarget` for per-scope view mode persistence. */
export function scopeKey(scope: ScopeTarget): string {
  if (scope.type === 'category') return `category:${scope.categoryId}`
  if (scope.type === 'feed') return `feed:${scope.feedId}`
  return scope.type
}

/**
 * Pinia store persisting UI theme, pane dimensions, view modes, typography,
 * reading behaviors, and customizable keyboard shortcuts.
 */
export const usePreferencesStore = defineStore('preferences', () => {
  const defaults = createDefaultPreferences()
  const persisted =
    typeof window !== 'undefined'
      ? readStorage<Partial<ReaderPreferences>>(localStorage, PREFERENCES_STORAGE_KEY, {})
      : {}

  const theme = ref<ThemePreference>(persisted.theme ?? defaults.theme)
  const defaultViewMode = ref<ViewMode>(persisted.defaultViewMode ?? defaults.defaultViewMode)
  const viewModeByScope = reactive<Record<string, ViewMode>>({
    ...(persisted.viewModeByScope ?? {}),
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

  function snapshot(): ReaderPreferences {
    return {
      theme: theme.value,
      defaultViewMode: defaultViewMode.value,
      viewModeByScope: { ...viewModeByScope },
      sidebarCollapsed: sidebarCollapsed.value,
      sidebarWidth: sidebarWidth.value,
      streamWidth: streamWidth.value,
      typography: { ...typography },
      reading: { ...reading },
      shortcuts: { ...shortcuts },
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
   * Returns the saved view mode for a given scope or falls back to `defaultViewMode`.
   */
  function getViewModeForScope(scope: ScopeTarget): ViewMode {
    const key = scopeKey(scope)
    return viewModeByScope[key] ?? defaultViewMode.value
  }

  /**
   * Updates and persists the view mode (`list` | `card` | `gallery`) for a specific scope.
   */
  function setViewModeForScope(scope: ScopeTarget | string, mode: ViewMode): void {
    const key = typeof scope === 'string' ? scope : scopeKey(scope)
    viewModeByScope[key] = mode
  }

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
      if (!parsed || typeof parsed !== 'object') return false

      if (parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system') {
        theme.value = parsed.theme
      }
      if (
        parsed.defaultViewMode === 'list' ||
        parsed.defaultViewMode === 'card' ||
        parsed.defaultViewMode === 'gallery'
      ) {
        defaultViewMode.value = parsed.defaultViewMode
      }
      if (parsed.viewModeByScope && typeof parsed.viewModeByScope === 'object') {
        for (const [k, v] of Object.entries(parsed.viewModeByScope)) {
          if (v === 'list' || v === 'card' || v === 'gallery') {
            viewModeByScope[k] = v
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
      return true
    } catch {
      return false
    }
  }

  return {
    theme,
    defaultViewMode,
    viewModeByScope,
    sidebarCollapsed,
    sidebarWidth,
    streamWidth,
    typography,
    reading,
    shortcuts,
    getViewModeForScope,
    setViewModeForScope,
    setShortcut,
    resetShortcuts,
    exportSettingsJson,
    importSettingsJson,
  }
})
