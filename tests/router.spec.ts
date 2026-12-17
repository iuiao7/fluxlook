import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import router from '@/router'
import { useAuthStore } from '@/stores/auth'

describe('router default route', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    localStorage.clear()
    sessionStorage.clear()
    const auth = useAuthStore()
    await auth.enterDemoMode()
  })

  it('redirects root and unknown paths to /all when authenticated', async () => {
    await router.push('/')
    await router.isReady()
    expect(router.currentRoute.value.path).toBe('/all')
    expect(router.currentRoute.value.meta.scopeType).toBe('all')

    await router.push('/non-existent-route')
    expect(router.currentRoute.value.path).toBe('/all')

    await router.push('/login')
    expect(router.currentRoute.value.path).toBe('/all')
  })
})
