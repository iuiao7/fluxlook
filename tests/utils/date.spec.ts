import { describe, expect, it } from 'vitest'
import { formatDateGroupLabel, formatRelativeTime, getPublishedAfterTimestamp } from '@/utils/date'

describe('date utilities', () => {
  const anchor = new Date('2026-12-16T12:00:00.000Z')

  it('computes publishedAfter unix timestamps for range filters', () => {
    expect(getPublishedAfterTimestamp('all', anchor)).toBeUndefined()
    const todayTs = getPublishedAfterTimestamp('today', anchor)
    const sevenDaysTs = getPublishedAfterTimestamp('7d', anchor)
    const thirtyDaysTs = getPublishedAfterTimestamp('30d', anchor)

    expect(todayTs).toBeTypeOf('number')
    expect(sevenDaysTs).toBe(Math.floor((anchor.getTime() - 7 * 86_400_000) / 1000))
    expect(thirtyDaysTs).toBe(Math.floor((anchor.getTime() - 30 * 86_400_000) / 1000))
  })

  it('formats relative time in zh-CN and en-US', () => {
    expect(formatRelativeTime('2026-12-16T11:45:00.000Z', 'zh-CN', anchor)).toBe('15 分钟前')
    expect(formatRelativeTime('2026-12-16T11:45:00.000Z', 'en-US', anchor)).toBe('15m ago')
    expect(formatRelativeTime('2026-12-14T12:00:00.000Z', 'zh-CN', anchor)).toBe('2 天前')
    expect(formatRelativeTime('2026-12-14T12:00:00.000Z', 'en-US', anchor)).toBe('2d ago')
  })

  it('formats calendar date group headers in zh-CN and en-US', () => {
    expect(formatDateGroupLabel('2026-12-16T08:00:00.000Z', 'zh-CN', anchor)).toBe('今天')
    expect(formatDateGroupLabel('2026-12-16T08:00:00.000Z', 'en-US', anchor)).toBe('Today')
    expect(formatDateGroupLabel('2026-12-15T12:00:00.000Z', 'zh-CN', anchor)).toBe('昨天')
    expect(formatDateGroupLabel('2026-12-15T12:00:00.000Z', 'en-US', anchor)).toBe('Yesterday')
  })
})
