import type { DeduplicateMode, MinifluxEntry } from '@/types'

/**
 * Extracts the normalized deduplication key for a single entry.
 * Returns `null` when the target field is missing, nullish, or whitespace-only so entries
 * lacking metadata are never collapsed together as false duplicates.
 */
function extractKey(entry: MinifluxEntry, mode: Exclude<DeduplicateMode, 'none'>): string | null {
  const raw =
    mode === 'hash'
      ? (entry.hash ?? '')
      : mode === 'title'
        ? (entry.title ?? '').toLowerCase()
        : (entry.url ?? '')

  const normalized = String(raw).trim()
  return normalized.length > 0 ? normalized : null
}

/**
 * Removes duplicate Miniflux entries in-memory while preserving original order.
 * Keeps the first occurrence for any matching non-empty `hash`, normalized `title`, or `url`.
 *
 * @param entries - Ordered entry list from Miniflux.
 * @param mode - Deduplication strategy (`'none' | 'hash' | 'title' | 'url'`).
 * @returns Deduplicated array of entries.
 */
export function deduplicateEntries(
  entries: MinifluxEntry[],
  mode: DeduplicateMode,
): MinifluxEntry[] {
  if (mode === 'none') return entries

  const seen = new Set<string>()
  const result: MinifluxEntry[] = []

  for (const entry of entries) {
    const key = extractKey(entry, mode)
    if (key === null) {
      result.push(entry)
      continue
    }
    if (!seen.has(key)) {
      seen.add(key)
      result.push(entry)
    }
  }

  return result
}
