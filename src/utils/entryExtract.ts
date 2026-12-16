import type { MinifluxEntry } from '@/types'

/**
 * Extracts a concise plain-text preview snippet from entry HTML content.
 */
export function extractEntrySummary(entry: MinifluxEntry, maxLength = 120): string {
  const plain = entry.content
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (plain.length <= maxLength) return plain
  return `${plain.slice(0, maxLength).trimEnd()}…`
}

/**
 * Resolves the best cover image URL from either image enclosures or the first `<img>` in entry HTML.
 */
export function extractEntryCoverImage(entry: MinifluxEntry): string | null {
  const imageEnclosure = entry.enclosures?.find((enc) => enc.mime_type.startsWith('image/'))
  if (imageEnclosure?.url) {
    return imageEnclosure.url
  }

  const match = entry.content.match(/<img[^>]+src=["']([^"']+)["']/i)
  return match?.[1] ?? null
}
