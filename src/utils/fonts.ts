/**
 * Shared UI and reader font presets plus CSS `font-family` resolution helpers.
 */

export interface FontPreset {
  id: 'system' | 'sans' | 'serif' | 'mono'
  css: string
}

/** Built-in font stacks matching Folo's clean cross-platform typography. */
export const FONT_PRESETS: Record<FontPreset['id'], string> = {
  system: "'Inter', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif",
  sans: "'Inter', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif",
  serif: "'Source Serif 4', 'Noto Serif SC', Georgia, Cambria, serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
}

/**
 * Resolves a stored font identifier (`system` | `sans` | `serif` | `mono`) or custom
 * user-entered CSS `font-family` string into a valid CSS font stack.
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
  return trimmed
}
