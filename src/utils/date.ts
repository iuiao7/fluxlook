import type { AppLocale, DateRangeFilter } from '@/types'

const MS_PER_DAY = 86_400_000

/**
 * Computes the Unix timestamp (seconds) lower bound for a date range preset.
 * Returns `undefined` when `range === 'all'`.
 *
 * @param range - Relative date filter preset.
 * @param now - Optional reference date (defaults to current time).
 * @returns Unix epoch seconds for Miniflux `published_after` parameter.
 */
export function getPublishedAfterTimestamp(
  range: DateRangeFilter,
  now: Date = new Date(),
): number | undefined {
  if (range === 'all') return undefined

  if (range === 'today') {
    const startOfDay = new Date(now)
    startOfDay.setHours(0, 0, 0, 0)
    return Math.floor(startOfDay.getTime() / 1000)
  }

  const days = range === '7d' ? 7 : 30
  return Math.floor((now.getTime() - days * MS_PER_DAY) / 1000)
}

/**
 * Formats an ISO-8601 timestamp as a compact human-readable relative string.
 *
 * @param isoDate - ISO-8601 date string from Miniflux.
 * @param locale - Active UI locale (`'zh-CN' | 'en-US'`).
 * @param now - Optional reference date (defaults to current time).
 * @returns Localized relative time label (e.g. `15 分钟前` or `15m ago`).
 */
export function formatRelativeTime(
  isoDate: string,
  locale: AppLocale,
  now: Date = new Date(),
): string {
  const target = new Date(isoDate)
  if (Number.isNaN(target.getTime())) return ''

  const diffSeconds = Math.max(0, Math.floor((now.getTime() - target.getTime()) / 1000))

  if (diffSeconds < 60) {
    return locale === 'zh-CN' ? '刚刚' : 'just now'
  }

  const diffMinutes = Math.floor(diffSeconds / 60)
  if (diffMinutes < 60) {
    return locale === 'zh-CN' ? `${diffMinutes} 分钟前` : `${diffMinutes}m ago`
  }

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) {
    return locale === 'zh-CN' ? `${diffHours} 小时前` : `${diffHours}h ago`
  }

  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 30) {
    return locale === 'zh-CN' ? `${diffDays} 天前` : `${diffDays}d ago`
  }

  return target.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/**
 * Formats an ISO-8601 timestamp into a full localized date-time string for article headers.
 *
 * @param isoDate - ISO-8601 date string.
 * @param locale - Active UI locale.
 * @returns Formatted date-time string.
 */
export function formatFullDateTime(isoDate: string, locale: AppLocale): string {
  const target = new Date(isoDate)
  if (Number.isNaN(target.getTime())) return ''
  return target.toLocaleString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Formats an ISO-8601 timestamp into a calendar day section header (`今天` / `昨天` / date).
 *
 * @param isoDate - ISO-8601 date string.
 * @param locale - Active UI locale (`'zh-CN' | 'en-US'`).
 * @param now - Optional reference date (defaults to current time).
 * @returns Localized day group label.
 */
export function formatDateGroupLabel(
  isoDate: string,
  locale: AppLocale,
  now: Date = new Date(),
): string {
  const target = new Date(isoDate)
  if (Number.isNaN(target.getTime())) return ''

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime()
  const dayDiff = Math.round((startOfToday - startOfTarget) / MS_PER_DAY)

  if (dayDiff === 0) {
    return locale === 'zh-CN' ? '今天' : 'Today'
  }
  if (dayDiff === 1) {
    return locale === 'zh-CN' ? '昨天' : 'Yesterday'
  }

  return target.toLocaleDateString(locale, {
    year: target.getFullYear() === now.getFullYear() ? undefined : 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
