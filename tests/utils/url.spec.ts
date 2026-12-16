import { describe, expect, it } from 'vitest'
import type { MinifluxEntry } from '@/types'
import { extractEntryCoverImage, extractEntrySummary } from '@/utils/entryExtract'
import { sanitizeExternalUrl } from '@/utils/url'

function makeEntry(content: string, enclosures: MinifluxEntry['enclosures'] = null): MinifluxEntry {
  return {
    id: 1,
    user_id: 1,
    feed_id: 1,
    status: 'unread',
    hash: 'h',
    title: 'T',
    url: 'https://example.com',
    comments_url: '',
    published_at: '2026-12-16T00:00:00Z',
    created_at: '2026-12-16T00:00:00Z',
    changed_at: '2026-12-16T00:00:00Z',
    content,
    author: '',
    share_code: '',
    starred: false,
    reading_time: 1,
    enclosures,
    tags: [],
  }
}

describe('sanitizeExternalUrl & entryExtract', () => {
  it('allows only http/https for navigation links and optional data:image for images', () => {
    expect(sanitizeExternalUrl('https://example.com/a?b=1')).toBe('https://example.com/a?b=1')
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull()
    expect(sanitizeExternalUrl('data:text/html,<script>1</script>')).toBeNull()
    expect(sanitizeExternalUrl('data:image/png;base64,AAA', false)).toBeNull()
    expect(sanitizeExternalUrl('data:image/png;base64,AAA', true)).toBe('data:image/png;base64,AAA')
  })

  it('strips style/script blocks and decodes entities in extractEntrySummary', () => {
    const entry = makeEntry('<style>.x{color:red}</style><p>Tom &amp; Jerry &quot;2026&quot;</p><script>alert(1)</script>')
    expect(extractEntrySummary(entry)).toBe('Tom & Jerry "2026"')
  })

  it('decodes HTML entities and rejects javascript URLs in extractEntryCoverImage', () => {
    const valid = makeEntry('<img src="https://img.example.com/p.jpg?w=800&amp;h=600" />')
    expect(extractEntryCoverImage(valid)).toBe('https://img.example.com/p.jpg?w=800&h=600')

    const malicious = makeEntry('<img src="javascript:alert(1)" />')
    expect(extractEntryCoverImage(malicious)).toBeNull()
  })
})
