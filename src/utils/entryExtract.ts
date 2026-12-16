import type { MinifluxEntry } from '@/types'
import { sanitizeExternalUrl } from './url'

const ENTITY_MAP: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
}

function decodeBasicEntities(input: string): string {
  return input.replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/gi, (match) => {
    return ENTITY_MAP[match.toLowerCase()] ?? match
  })
}

/**
 * Extracts a concise plain-text preview snippet from entry HTML content,
 * removing `<style>`/`<script>` blocks and decoding basic HTML entities.
 */
export function extractEntrySummary(entry: MinifluxEntry, maxLength = 120): string {
  const withoutBlocks = entry.content
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
  const plain = decodeBasicEntities(withoutBlocks.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()

  if (plain.length <= maxLength) return plain
  return `${plain.slice(0, maxLength).trimEnd()}…`
}

/**
 * Resolves the best sanitized cover image URL from either image enclosures or the first `<img>` in entry HTML.
 */
export function extractEntryCoverImage(entry: MinifluxEntry): string | null {
  const imageEnclosure = entry.enclosures?.find((enc) => enc.mime_type.startsWith('image/'))
  if (imageEnclosure?.url) {
    const safeEnclosure = sanitizeExternalUrl(decodeBasicEntities(imageEnclosure.url), true)
    if (safeEnclosure) return safeEnclosure
  }

  const match = entry.content.match(/<img[^>]+src=["']([^"']+)["']/i)
  if (!match?.[1]) return null
  return sanitizeExternalUrl(decodeBasicEntities(match[1]), true)
}
