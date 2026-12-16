import { describe, expect, it } from 'vitest'
import type { MinifluxFeed } from '@/types'
import { filterFeedsByPattern, replaceFeedHost } from '@/utils/rssUrl'

function makeFeed(id: number, title: string, feedUrl: string): MinifluxFeed {
  return {
    id,
    user_id: 1,
    feed_url: feedUrl,
    site_url: 'https://example.com',
    title,
    checked_at: '2026-12-16T00:00:00Z',
    next_check_at: '2026-12-16T01:00:00Z',
    etag_header: '',
    last_modified_header: '',
    parsing_error_message: '',
    parsing_error_count: 0,
    scraper_rules: '',
    rewrite_rules: '',
    crawler: false,
    blocklist_rules: '',
    keeplist_rules: '',
    urlrewrite_rules: '',
    user_agent: '',
    cookie: '',
    username: '',
    password: '',
    disabled: false,
    no_media_player: false,
    ignore_http_cache: false,
    allow_self_signed_certificates: false,
    fetch_via_proxy: false,
    hide_globally: false,
    apprise_service_urls: '',
    disable_http2: false,
    category: { id: 1, user_id: 1, title: 'Tech' },
  }
}

describe('replaceFeedHost', () => {
  it('replaces host while preserving protocol, path, and query string', () => {
    expect(
      replaceFeedHost('https://rsshub.app/github/trending/daily?since=weekly', 'rsshub.myhost.com:8443'),
    ).toBe('https://rsshub.myhost.com:8443/github/trending/daily?since=weekly')
  })

  it('accepts full URL with scheme as newHost and updates protocol + host', () => {
    expect(replaceFeedHost('https://rsshub.app/twitter/user/foo', 'http://127.0.0.1:1200')).toBe(
      'http://127.0.0.1:1200/twitter/user/foo',
    )
  })

  it('returns original string when feedUrl or newHost is invalid/empty', () => {
    expect(replaceFeedHost('not-a-url', 'rsshub.local')).toBe('not-a-url')
    expect(replaceFeedHost('https://rsshub.app/a', '   ')).toBe('https://rsshub.app/a')
  })
})

describe('filterFeedsByPattern', () => {
  it('filters feeds case-insensitively by feed_url or title', () => {
    const feeds = [
      makeFeed(1, 'Vue Blog', 'https://blog.vuejs.org/feed.xml'),
      makeFeed(2, 'GH Trending', 'https://rsshub.app/github/trending'),
    ]
    expect(filterFeedsByPattern(feeds, 'RSSHUB').map((f) => f.id)).toEqual([2])
    expect(filterFeedsByPattern(feeds, 'vue').map((f) => f.id)).toEqual([1])
    expect(filterFeedsByPattern(feeds, '').map((f) => f.id)).toEqual([1, 2])
  })
})
