import type { MinifluxFeed } from '@/types'

/**
 * Replaces the host (and optional protocol/port) of a feed URL while preserving
 * its path and query parameters. Useful for migrating RSSHub instances in bulk.
 *
 * @param feedUrl - Existing subscription URL.
 * @param newHost - Replacement host (e.g. `rsshub.myhost.com`) or full origin (`https://rsshub.myhost.com`).
 * @returns Updated URL string, or the original `feedUrl` if either input is invalid.
 */
export function replaceFeedHost(feedUrl: string, newHost: string): string {
  const trimmedHost = newHost.trim()
  if (!trimmedHost) return feedUrl

  try {
    const parsedFeed = new URL(feedUrl)
    const hasScheme = /^https?:\/\//i.test(trimmedHost)
    const parsedTarget = new URL(hasScheme ? trimmedHost : `${parsedFeed.protocol}//${trimmedHost}`)

    parsedFeed.protocol = parsedTarget.protocol
    parsedFeed.host = parsedTarget.host
    return parsedFeed.toString()
  } catch {
    return feedUrl
  }
}

/**
 * Filters feeds case-insensitively by matching a query substring against `feed_url` or `title`.
 *
 * @param feeds - Full list of Miniflux feeds.
 * @param query - Substring filter pattern.
 * @returns Matching subset of feeds.
 */
export function filterFeedsByPattern(feeds: MinifluxFeed[], query: string): MinifluxFeed[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return feeds

  return feeds.filter(
    (feed) =>
      feed.feed_url.toLowerCase().includes(normalized) ||
      feed.title.toLowerCase().includes(normalized),
  )
}
