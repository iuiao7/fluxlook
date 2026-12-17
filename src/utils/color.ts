const FULL_HEX_RE = /^#?([0-9a-fA-F]{6})$/
const SHORT_HEX_RE = /^#?([0-9a-fA-F]{3})$/

export interface HsvColor {
  /** Hue angle in `[0, 360)`. */
  h: number
  /** Saturation percentage in `[0, 100]`. */
  s: number
  /** Value/brightness percentage in `[0, 100]`. */
  v: number
}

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

/**
 * Converts a CSS hex color to HSV (`h: 0..360`, `s: 0..100`, `v: 0..100`).
 */
export function hexToHsv(hex: string): HsvColor {
  const normalized = normalizeHexColor(hex) ?? '#ff5c00'
  const r = Number.parseInt(normalized.slice(1, 3), 16) / 255
  const g = Number.parseInt(normalized.slice(3, 5), 16) / 255
  const b = Number.parseInt(normalized.slice(5, 7), 16) / 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min

  let h = 0
  if (delta !== 0) {
    if (max === r) {
      h = 60 * (((g - b) / delta) % 6)
    } else if (max === g) {
      h = 60 * ((b - r) / delta + 2)
    } else {
      h = 60 * ((r - g) / delta + 4)
    }
  }
  if (h < 0) h += 360

  const s = max === 0 ? 0 : (delta / max) * 100
  const v = max * 100

  return {
    h: Math.round(h),
    s: Math.round(s),
    v: Math.round(v),
  }
}

/**
 * Converts HSV (`h: 0..360`, `s: 0..100`, `v: 0..100`) to lowercase `#rrggbb`.
 */
export function hsvToHex(h: number, s: number, v: number): string {
  const clampedH = ((h % 360) + 360) % 360
  const clampedS = Math.min(100, Math.max(0, s)) / 100
  const clampedV = Math.min(100, Math.max(0, v)) / 100

  const c = clampedV * clampedS
  const x = c * (1 - Math.abs(((clampedH / 60) % 2) - 1))
  const m = clampedV - c

  let rPrime = 0
  let gPrime = 0
  let bPrime = 0

  if (clampedH < 60) {
    rPrime = c
    gPrime = x
  } else if (clampedH < 120) {
    rPrime = x
    gPrime = c
  } else if (clampedH < 180) {
    gPrime = c
    bPrime = x
  } else if (clampedH < 240) {
    gPrime = x
    bPrime = c
  } else if (clampedH < 300) {
    rPrime = x
    bPrime = c
  } else {
    rPrime = c
    bPrime = x
  }

  const toHex = (channel: number): string =>
    Math.round((channel + m) * 255)
      .toString(16)
      .padStart(2, '0')

  return `#${toHex(rPrime)}${toHex(gPrime)}${toHex(bPrime)}`
}
