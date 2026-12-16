import { describe, expect, it } from 'vitest'
import type { MinifluxEntry } from '@/types'
import { deduplicateEntries } from '@/utils/deduplicate'

function makeEntry(overrides: Partial<MinifluxEntry> & { id: number }): MinifluxEntry {
  return {
    user_id: 1,
    feed_id: 10,
    status: 'unread',
    hash: `hash-${overrides.id}`,
    title: `Title ${overrides.id}`,
    url: `https://example.com/${overrides.id}`,
    comments_url: '',
    published_at: '2026-12-16T10:00:00Z',
    created_at: '2026-12-16T10:00:00Z',
    changed_at: '2026-12-16T10:00:00Z',
    content: '<p>Body</p>',
    author: 'Author',
    share_code: '',
    starred: false,
    reading_time: 2,
    enclosures: null,
    tags: [],
    ...overrides,
  }
}

describe('deduplicateEntries', () => {
  it('returns all entries unchanged when mode is none', () => {
    const entries = [
      makeEntry({ id: 1, hash: 'same', title: 'Same', url: 'https://a.com/1' }),
      makeEntry({ id: 2, hash: 'same', title: 'Same', url: 'https://a.com/1' }),
    ]
    expect(deduplicateEntries(entries, 'none').map((e) => e.id)).toEqual([1, 2])
  })

  it('deduplicates by hash, title, or url while preserving first occurrence order', () => {
    const entries = [
      makeEntry({ id: 1, hash: 'h1', title: 'Alpha', url: 'https://a.com/1' }),
      makeEntry({ id: 2, hash: 'h1', title: 'Beta', url: 'https://a.com/2' }),
      makeEntry({ id: 3, hash: 'h3', title: 'alpha ', url: 'https://a.com/3' }),
      makeEntry({ id: 4, hash: 'h4', title: 'Delta', url: 'https://a.com/1' }),
    ]

    expect(deduplicateEntries(entries, 'hash').map((e) => e.id)).toEqual([1, 3, 4])
    expect(deduplicateEntries(entries, 'title').map((e) => e.id)).toEqual([1, 2, 4])
    expect(deduplicateEntries(entries, 'url').map((e) => e.id)).toEqual([1, 2, 3])
  })

  it('keeps entries whose deduplication key is empty or whitespace', () => {
    const entries = [
      makeEntry({ id: 1, hash: '', title: '   ', url: '' }),
      makeEntry({ id: 2, hash: ' ', title: '', url: '   ' }),
    ]

    expect(deduplicateEntries(entries, 'hash').map((e) => e.id)).toEqual([1, 2])
    expect(deduplicateEntries(entries, 'title').map((e) => e.id)).toEqual([1, 2])
    expect(deduplicateEntries(entries, 'url').map((e) => e.id)).toEqual([1, 2])
  })

  it('does not throw when deduplication fields are null or undefined at runtime', () => {
    const entries = [
      makeEntry({ id: 1, title: null as unknown as string, url: undefined as unknown as string }),
      makeEntry({ id: 2, hash: undefined as unknown as string, title: 'Valid' }),
    ]

    expect(deduplicateEntries(entries, 'title').map((e) => e.id)).toEqual([1, 2])
    expect(deduplicateEntries(entries, 'url').map((e) => e.id)).toEqual([1, 2])
    expect(deduplicateEntries(entries, 'hash').map((e) => e.id)).toEqual([1, 2])
  })
})
