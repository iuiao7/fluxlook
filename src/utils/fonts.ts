/**
 * Shared UI and reader font presets, curated named font options,
 * and CSS `font-family` resolution helpers.
 */

export interface FontPreset {
  id: 'system' | 'sans' | 'serif' | 'mono'
  css: string
}

export interface NamedFontOption {
  value: string
  label: string
  previewCss: string
}

/** Built-in font stacks matching FluxLook's cross-platform typography presets. */
export const FONT_PRESETS: Record<FontPreset['id'], string> = {
  system: "'Inter', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif",
  sans: "'Inter', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif",
  serif: "'Source Serif 4', 'Noto Serif SC', Georgia, Cambria, serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
}

/** Curated cross-platform UI and reading font choices shown in dropdown selectors. */
export const NAMED_FONT_OPTIONS: NamedFontOption[] = [
  { value: 'SN Pro', label: 'SN Pro', previewCss: "'SN Pro', sans-serif" },
  { value: 'SF Pro', label: 'SF Pro', previewCss: "'SF Pro', -apple-system, sans-serif" },
  { value: 'Segoe UI', label: 'Segoe UI', previewCss: "'Segoe UI', sans-serif" },
  { value: 'Helvetica', label: 'Helvetica', previewCss: "Helvetica, Arial, sans-serif" },
  { value: 'Arial', label: 'Arial', previewCss: "Arial, sans-serif" },
  { value: 'PingFang SC', label: 'PingFang SC', previewCss: "'PingFang SC', sans-serif" },
  { value: 'PingFang TC', label: 'PingFang TC', previewCss: "'PingFang TC', sans-serif" },
  { value: 'PingFang HK', label: 'PingFang HK', previewCss: "'PingFang HK', sans-serif" },
  { value: 'Microsoft YaHei', label: 'Microsoft YaHei', previewCss: "'Microsoft YaHei', sans-serif" },
  { value: 'Microsoft JhengHei', label: 'Microsoft JhengHei', previewCss: "'Microsoft JhengHei', sans-serif" },
  { value: 'Yu Gothic', label: 'Yu Gothic', previewCss: "'Yu Gothic', sans-serif" },
  { value: 'Hiragino Sans', label: 'Hiragino Sans', previewCss: "'Hiragino Sans', sans-serif" },
]

/**
 * Resolves a stored font identifier (`system` | `sans` | `serif` | `mono`),
 * a single named font (e.g. `PingFang SC`), or a custom user-entered CSS
 * `font-family` string into a valid CSS font stack.
 */
export function resolveFontFamilyCss(
  value: string | undefined,
  fallbackId: FontPreset['id'] = 'system',
): string {
  const trimmed = (value ?? '').trim()
  if (!trimmed) return FONT_PRESETS[fallbackId]
  if (trimmed in FONT_PRESETS) {
    return FONT_PRESETS[trimmed as FontPreset['id']]
  }
  const named = NAMED_FONT_OPTIONS.find((item) => item.value === trimmed)
  if (named) {
    return named.previewCss
  }
  if (!trimmed.includes(',') && !trimmed.includes("'") && !trimmed.includes('"')) {
    return `'${trimmed}', sans-serif`
  }
  return trimmed
}
