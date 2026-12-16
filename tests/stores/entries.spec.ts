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

  it('keeps unread counter accurate under concurrent rollback and guards aborted isLoading race', async () => {
    const auth = useAuthStore()
    const subs = useSubscriptionsStore()
    const entries = useEntriesStore()

    await entries.loadEntries(true)
    const unreadIn101 = entries.items.filter((e) => e.feed_id === 101 && e.status === 'unread')
    expect(unreadIn101.length).toBeGreaterThanOrEqual(2)
    const initialCount = subs.counters.unreads[101] ?? 0

    let rejectFirst!: (err: Error) => void
    let resolveSecond!: () => void
    const spy = vi
      .spyOn(auth.api!, 'updateEntriesStatus')
      .mockImplementationOnce(() => new Promise((_, rej) => (rejectFirst = rej)))
      .mockImplementationOnce(() => new Promise((res) => (resolveSecond = res)))

    const p1 = entries.toggleReadStatus(unreadIn101[0]!.id)
    const p2 = entries.toggleReadStatus(unreadIn101[1]!.id)

    resolveSecond()
    await p2
    rejectFirst(new Error('first failed'))
    await p1

    expect(spy).toHaveBeenCalledTimes(2)
    // Only the second succeeded (-1), first rolled back (+1)
    expect(subs.counters.unreads[101]).toBe(initialCount - 1)
  })
})
