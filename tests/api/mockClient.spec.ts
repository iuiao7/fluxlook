import { describe, expect, it } from 'vitest'
import { createReaderApi } from '@/api'

describe('MockReaderApi', () => {
  it('provides seeded demo data and updates entry status, bookmark, and full content in memory', async () => {
    const api = createReaderApi({ mode: 'demo', serverUrl: 'demo://local' })

    const me = await api.getMe()
    expect(me.username).toBe('fluxbook-demo')

    const initial = await api.getEntries({ status: 'unread', limit: 50, offset: 0 })
    expect(initial.entries.length).toBeGreaterThanOrEqual(4)

    const first = initial.entries[0]!
    expect(first.status).toBe('unread')

    await api.updateEntriesStatus([first.id], 'read')
    const updated = await api.getEntry(first.id)
    expect(updated.status).toBe('read')

    await api.toggleBookmark(first.id)
    const starred = await api.getEntry(first.id)
    expect(starred.starred).toBe(!first.starred)

    const fetchedHtml = await api.fetchEntryContent(first.id)
    expect(fetchedHtml).toContain('article')
  })

  it('supports feed discovery and creating/deleting feeds in demo mode', async () => {
    const api = createReaderApi({ mode: 'demo', serverUrl: 'demo://local' })

    const discovered = await api.discoverFeeds('https://example.org')
    expect(discovered.length).toBeGreaterThan(0)

    const categories = await api.getCategories()
    const newId = await api.createFeed({
      feed_url: 'https://example.org/rss.xml',
      category_id: categories[0]!.id,
    })
    expect(newId).toBeGreaterThan(0)

    const feeds = await api.getFeeds()
    expect(feeds.some((f) => f.id === newId)).toBe(true)

    await api.deleteFeed(newId)
    const afterDelete = await api.getFeeds()
    expect(afterDelete.some((f) => f.id === newId)).toBe(false)
  })

  it('escapes XML characters in exportOpml and prevents orphaning feeds on deleteCategory', async () => {
    const api = createReaderApi({ mode: 'demo', serverUrl: 'demo://local' })
    const categories = await api.getCategories()

    await api.createFeed({
      feed_url: 'https://example.org/rss?a=1&b=2',
      category_id: categories[0]!.id,
    })

    const opml = await api.exportOpml()
    expect(opml).toContain('a=1&amp;b=2')

    await expect(api.deleteCategory(categories[0]!.id)).rejects.toThrow()
  })
})
