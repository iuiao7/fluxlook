import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '@/stores/auth'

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
    expect(localStorage.getItem('fluxbook:auth')).toContain('tok')
    expect(sessionStorage.getItem('fluxbook:auth')).toBeNull()

    auth.logout()
    expect(auth.isAuthenticated).toBe(false)
    expect(localStorage.getItem('fluxbook:auth')).toBeNull()

    await auth.login({ mode: 'token', serverUrl: 'https://rss.example.com', token: 'sess' }, false)
    expect(sessionStorage.getItem('fluxbook:auth')).toContain('sess')
    expect(localStorage.getItem('fluxbook:auth')).toBeNull()
  })

  it('enters demo mode without network requests and clears cleanly on logout', async () => {
    const auth = useAuthStore()
    await auth.enterDemoMode()

    expect(auth.isAuthenticated).toBe(true)
    expect(auth.isDemoMode).toBe(true)
    expect(auth.user?.username).toBe('fluxbook-demo')

    auth.logout()
    expect(auth.isAuthenticated).toBe(false)
    expect(auth.isDemoMode).toBe(false)
  })
})
