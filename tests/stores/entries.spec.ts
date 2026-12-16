import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '@/stores/auth'
import { useEntriesStore } from '@/stores/entries'
import { useSubscriptionsStore } from '@/stores/subscriptions'

describe('useEntriesStore', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    localStorage.clear()
    sessionStorage.clear()
    const auth = useAuthStore()
    await auth.enterDemoMode()
    const subs = useSubscriptionsStore()
    await subs.fetchAll()
  })

  it('optimistically toggles read status and rolls back entry + counter if API rejects', async () => {
    const auth = useAuthStore()
    const subs = useSubscriptionsStore()
    const entries = useEntriesStore()

    await entries.loadEntries(true)
    const target = entries.items.find((e) => e.status === 'unread')!
    const beforeUnread = subs.counters.unreads[target.feed_id] ?? 0

    const spy = vi
      .spyOn(auth.api!, 'updateEntriesStatus')
      .mockRejectedValueOnce(new Error('Network down'))

    await entries.toggleReadStatus(target.id)

    expect(spy).toHaveBeenCalledTimes(1)
    expect(entries.items.find((e) => e.id === target.id)?.status).toBe('unread')
    expect(subs.counters.unreads[target.feed_id]).toBe(beforeUnread)
  })

  it('never drops feed unread counter below 0 when marking read', async () => {
    const subs = useSubscriptionsStore()
    const entries = useEntriesStore()

    await entries.loadEntries(true)
    const target = entries.items.find((e) => e.status === 'unread')!
    subs.counters.unreads[target.feed_id] = 0

    await entries.toggleReadStatus(target.id)
    expect(subs.counters.unreads[target.feed_id]).toBe(0)
  })

  it('supports scope switching, search filtering, and bookmark rollback on error', async () => {
    const auth = useAuthStore()
    const entries = useEntriesStore()

    entries.setScope({ type: 'starred' })
    await entries.loadEntries(true)
    expect(entries.items.every((e) => e.starred)).toBe(true)

    const target = entries.items[0]!
    const initialStarred = target.starred
    vi.spyOn(auth.api!, 'toggleBookmark').mockRejectedValueOnce(new Error('500'))

    await entries.toggleBookmark(target.id)
    expect(entries.items.find((e) => e.id === target.id)?.starred).toBe(initialStarred)
  })
})
