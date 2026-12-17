/**
 * FluxLook client-side UI, preferences, authentication, and navigation types.
 */

import type { SortDirection } from './miniflux'

/** Supported authentication modes for connecting to Miniflux or Demo mode. */
export type AuthMode = 'token' | 'basic' | 'demo'

/**
 * Persisted connection credentials for authenticating against Miniflux.
 */
export type AuthCredentials =
  | {
      mode: 'token'
      serverUrl: string
      token: string
    }
  | {
      mode: 'basic'
      serverUrl: string
      username: string
      password: string
    }
  | {
      mode: 'demo'
      serverUrl: string
    }

/** Built-in timeline scopes matching Folo's top navigation. */
export type BuiltinScopeType = 'all' | 'unread' | 'starred' | 'history'

/** Active navigation target controlling the middle EntryStream pane. */
export type ScopeTarget =
  | { type: BuiltinScopeType }
  | { type: 'category'; categoryId: number }
  | { type: 'feed'; feedId: number }

/** Client-side article deduplication strategy. */
export type DeduplicateMode = 'none' | 'hash' | 'title' | 'url'

/** Relative publication date filter preset. */
export type DateRangeFilter = 'all' | 'today' | '7d' | '30d'

/** Status filter applied inside the active scope. */
export type StreamStatusFilter = 'all' | 'unread' | 'read'

/** UI theme preference. */
export type ThemePreference = 'light' | 'dark' | 'system'

/** Reader canvas font family preset or custom CSS font-family name. */
export type ReaderFontFamily = 'sans' | 'serif' | 'mono' | (string & {})

/** Reader article title alignment options. */
export type TitleAlignment = 'left' | 'center'

/** Supported UI locales. */
export type AppLocale = 'zh-CN' | 'en-US'

/**
 * Global application appearance preferences.
 */
export interface AppearancePreferences {
  /** Global UI root font size in pixels (12..18). */
  uiFontSize: number
  /** Global UI font preset (`system` | `sans` | `serif` | `mono`) or custom font-family string. */
  uiFontFamily: string
  /** Primary brand accent hex color (defaults to `#ff5c00`). */
  accentColor: string
}

/**
 * Typography settings applied to the EntryReader canvas.
 */
export interface TypographyPreferences {
  /** Preset (`sans` | `serif` | `mono`) or custom CSS font-family string. */
  fontFamily: ReaderFontFamily
  /** Font size in pixels (14..22). */
  fontSize: number
  /** Unitless CSS line-height (1.5..2.0). */
  lineHeight: number
  /** Max article column width in ch units (56..80). */
  maxWidth: number
  titleAlign: TitleAlignment
}

/**
 * Behavioral preferences controlling reading workflows.
 */
export interface ReadingPreferences {
  /** Mark entries read automatically when scrolled past the top of the list viewport. */
  autoMarkReadOnScroll: boolean
  /** Mark unread entries read automatically after briefly hovering over them in the list. */
  autoMarkReadOnHover: boolean
  deduplicateMode: DeduplicateMode
  openOriginalInNewTab: boolean
  defaultFetchFullText: boolean
  direction: SortDirection
}

/** Global keyboard shortcut action identifiers. */
export type ShortcutAction =
  | 'nextEntry'
  | 'prevEntry'
  | 'toggleRead'
  | 'toggleStar'
  | 'fetchFullText'
  | 'openOriginal'
  | 'refresh'
  | 'focusSearch'
  | 'toggleSidebar'
  | 'showHelp'

/** Mapping from shortcut action to single-key binding string. */
export type ShortcutMap = Record<ShortcutAction, string>

/**
 * Complete user preference payload persisted locally and exportable as JSON.
 */
export interface ReaderPreferences {
  theme: ThemePreference
  appearance: AppearancePreferences
  sidebarCollapsed: boolean
  sidebarWidth: number
  streamWidth: number
  typography: TypographyPreferences
  reading: ReadingPreferences
  shortcuts: ShortcutMap
  /** Locally persisted custom category ID display order (empty uses server order). */
  categoryOrder: number[]
}

/**
 * Active filter state driving EntryStream queries.
 */
export interface StreamFilters {
  status: StreamStatusFilter
  search: string
  direction: SortDirection
  dateRange: DateRangeFilter
}
