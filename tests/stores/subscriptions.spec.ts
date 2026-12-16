import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '@/stores/auth'
import { useSubscriptionsStore } from '@/stores/subscriptions'

describe('useSubscriptionsStore', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    localStorage.clear()
    sessionStorage.clear()
    const auth = useAuthStore()
    await auth.enterDemoMode()
  })

  it('normalizes Miniflux <mime>;base64,<payload> icons without duplicating data prefix', async () => {
    const auth = useAuthStore()
    const subs = useSubscriptionsStore()

    vi.spyOn(auth.api!, 'getFeedIcon')
      .mockResolvedValueOnce({
        id: 1,
        mime_type: 'image/png',
        data: 'image/png;base64,iVBORw0KGgo=',
      })
      .mockResolvedValueOnce({
        id: 2,
        mime_type: 'image/x-icon',
        data: 'data:image/x-icon;base64,AAABAAE=',
      })
      .mockResolvedValueOnce({
        id: 3,
        mime_type: 'image/svg+xml',
        data: 'PHN2Zz48L3N2Zz4=',
      })

    expect(await subs.fetchFeedIcon(101)).toBe('data:image/png;base64,iVBORw0KGgo=')
    expect(await subs.fetchFeedIcon(102)).toBe('data:image/x-icon;base64,AAABAAE=')
    expect(await subs.fetchFeedIcon(201)).toBe('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=')
  })

  it('does not call markUserAllAsRead when scope is starred or history', async () => {
    const auth = useAuthStore()
    const subs = useSubscriptionsStore()
    await subs.fetchAll()
    const markAllSpy = vi.spyOn(auth.api!, 'markUserAllAsRead')

    await subs.markScopeAsRead({ type: 'starred' })
    await subs.markScopeAsRead({ type: 'history' })

    expect(markAllSpy).not.toHaveBeenCalled()
  })
})
