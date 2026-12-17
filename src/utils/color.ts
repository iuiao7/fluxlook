const FULL_HEX_RE = /^#?([0-9a-fA-F]{6})$/
const SHORT_HEX_RE = /^#?([0-9a-fA-F]{3})$/

/**
 * Normalizes a CSS hex color string to lowercase `#rrggbb` format.
 *
 * @param raw - User or persisted color string (with or without leading `#`).
 * @param allowShorthand - Whether 3-digit `#rgb` shorthand should expand to `#rrggbb`.
 * @returns Normalized `#rrggbb` string, or `null` when invalid.
 */
export function normalizeHexColor(raw: string, allowShorthand = true): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  const fullMatch = FULL_HEX_RE.exec(trimmed)
  if (fullMatch) {
    return `#${fullMatch[1]!.toLowerCase()}`
  }

  if (allowShorthand) {
    const shortMatch = SHORT_HEX_RE.exec(trimmed)
    if (shortMatch) {
      const [r, g, b] = shortMatch[1]!.toLowerCase().split('')
      return `#${r}${r}${g}${g}${b}${b}`
    }
  }

  return null
}

/**
 * Determines whether a `#rrggbb` color is perceptually light so foreground icons
 * inside color swatches can switch between dark and white ink for legible contrast.
 */
export function isLightHexColor(hex: string): boolean {
  const normalized = normalizeHexColor(hex)
  if (!normalized) return false
  const r = Number.parseInt(normalized.slice(1, 3), 16)
  const g = Number.parseInt(normalized.slice(3, 5), 16)
  const b = Number.parseInt(normalized.slice(5, 7), 16)
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b
  return luminance > 186
}
