/**
 * Safe external URL sanitization helpers preventing `javascript:` / `vbscript:` / HTML-data URI execution.
 */

const SAFE_DATA_IMAGE_RE =
  /^data:image\/(?:png|jpe?g|gif|webp|avif|svg\+xml|x-icon|vnd\.microsoft\.icon|bmp|tiff);/i

/**
 * Validates and returns a safe external URL (`http:` or `https:`, and optionally `data:image/*`),
 * or `null` when the URL uses a disallowed or dangerous scheme.
 *
 * @param rawUrl - Untrusted URL from feed metadata or HTML attributes.
 * @param allowDataImage - Set `true` for `<img>` sources and favicons; keep `false` for navigation links.
 * @returns Trimmed safe URL string, or `null` if unsafe/empty.
 */
export function sanitizeExternalUrl(rawUrl: string | null | undefined, allowDataImage = false): string | null {
  if (!rawUrl) return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null

  const normalized = trimmed.replace(/[\u0000-\u0020]+/g, '').toLowerCase()
  if (normalized.startsWith('http://') || normalized.startsWith('https://')) {
    return trimmed
  }
  if (allowDataImage && SAFE_DATA_IMAGE_RE.test(normalized)) {
    return trimmed
  }
  return null
}
