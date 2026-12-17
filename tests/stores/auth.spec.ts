import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '@/stores/auth'
import { useEntriesStore } from '@/stores/entries'
import { useSubscriptionsStore } from '@/stores/subscriptions'

describe('useAuthStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    sessionStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('persists credentials in localStorage when remember=true and sessionStorage when false', async () => {
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url.endsWith('/v1/me')) {
        return Promise.resolve(
          new Response(JSON.stringify({ id: 1, username: 'shawn', is_admin: true }), {
            status: 200,
          }),
        )
      }
      return Promise.resolve(new Response(JSON.stringify({ version: '2.3.4' }), { status: 200 }))
    })
    vi.stubGlobal('fetch', fetchMock)

    const auth = useAuthStore()
    await auth.login({ mode: 'token', serverUrl: 'https://rss.example.com', token: 'tok' }, true)

    expect(auth.isAuthenticated).toBe(true)
    expect(auth.user?.username).toBe('shawn')
    expect(localStorage.getItem('fluxlook:auth')).toContain('tok')
    expect(sessionStorage.getItem('fluxlook:auth')).toBeNull()

    auth.logout()
    expect(auth.isAuthenticated).toBe(false)
    expect(localStorage.getItem('fluxlook:auth')).toBeNull()

    await auth.login({ mode: 'token', serverUrl: 'https://rss.example.com', token: 'sess' }, false)
    expect(sessionStorage.getItem('fluxlook:auth')).toContain('sess')
    expect(localStorage.getItem('fluxlook:auth')).toBeNull()
  })

  it('enters demo mode without network requests and clears cleanly on logout', async () => {
    const auth = useAuthStore()
    await auth.enterDemoMode()

    expect(auth.isAuthenticated).toBe(true)
    expect(auth.isDemoMode).toBe(true)
    expect(auth.user?.username).toBe('fluxlook-demo')

    auth.logout()
    expect(auth.isAuthenticated).toBe(false)
    expect(auth.isDemoMode).toBe(false)
  })

  it('clears subscriptions and entries stores on logout and preserves credentials on transient network error', async () => {
    const auth = useAuthStore()
    const subs = useSubscriptionsStore()
    const entries = useEntriesStore()

    await auth.enterDemoMode()
    await subs.fetchAll()
    await entries.loadEntries(true)
    expect(subs.feeds.length).toBeGreaterThan(0)
    expect(entries.rawItems.length).toBeGreaterThan(0)

    auth.logout()
    expect(subs.feeds).toEqual([])
    expect(subs.categories).toEqual([])
    expect(entries.rawItems).toEqual([])
    expect(entries.activeEntryId).toBeNull()

    // Save token credentials and simulate transient network error on restoreSession
    localStorage.setItem(
      'fluxlook:auth',
      JSON.stringify({ mode: 'token', serverUrl: 'https://rss.example.com', token: 'keep-me' }),
    )
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNRESET')))

    const restored = await auth.restoreSession()
    expect(restored).toBe(false)
    expect(localStorage.getItem('fluxlook:auth')).toContain('keep-me')

    // 401 Unauthorized must wipe stored credentials
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error_message: 'Unauthorized' }), { status: 401 }),
      ),
    )
    const restoredAfter401 = await auth.restoreSession()
    expect(restoredAfter401).toBe(false)
    expect(localStorage.getItem('fluxlook:auth')).toBeNull()
  })
})
