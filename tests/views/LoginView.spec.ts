import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { GITHUB_REPO_SLUG, GITHUB_REPO_URL } from '@/utils/appMeta'
import LoginView from '@/views/LoginView.vue'

function makeTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/login', name: 'login', component: LoginView },
      { path: '/', name: 'reader', component: { template: '<div>Reader</div>' } },
    ],
  })
}

describe('LoginView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    sessionStorage.clear()
  })

  it('submits token credentials and navigates to / on success', async () => {
    const router = makeTestRouter()
    await router.push('/login')
    await router.isReady()

    const auth = useAuthStore()
    const loginSpy = vi.spyOn(auth, 'login').mockResolvedValueOnce()

    const wrapper = mount(LoginView, {
      global: {
        plugins: [router],
      },
    })

    const githubLink = wrapper.find('[data-testid="login-github-link"]')
    expect(githubLink.attributes('href')).toBe(GITHUB_REPO_URL)
    expect(githubLink.text()).toContain(GITHUB_REPO_SLUG)

    await wrapper.find('[data-testid="server-url-input"]').setValue('https://rss.example.com')
    await wrapper.find('[data-testid="token-input"]').setValue('api-key-123')
    await wrapper.find('[data-testid="login-form"]').trigger('submit.prevent')

    await vi.waitFor(() => {
      expect(loginSpy).toHaveBeenCalledWith(
        {
          mode: 'token',
          serverUrl: 'https://rss.example.com',
          token: 'api-key-123',
        },
        true,
      )
      expect(router.currentRoute.value.path).toBe('/')
    })
  })

  it('displays inline error message when login rejects and supports Demo mode button', async () => {
    const router = makeTestRouter()
    await router.push('/login')
    await router.isReady()

    const auth = useAuthStore()
    vi.spyOn(auth, 'login').mockRejectedValueOnce(new Error('Invalid API key'))
    const demoSpy = vi.spyOn(auth, 'enterDemoMode').mockResolvedValueOnce()

    const wrapper = mount(LoginView, {
      global: {
        plugins: [router],
      },
    })

    const githubLink = wrapper.find('[data-testid="login-github-link"]')
    expect(githubLink.attributes('href')).toBe(GITHUB_REPO_URL)
    expect(githubLink.text()).toContain(GITHUB_REPO_SLUG)

    await wrapper.find('[data-testid="server-url-input"]').setValue('https://rss.example.com')
    await wrapper.find('[data-testid="token-input"]').setValue('bad-key')
    await wrapper.find('[data-testid="login-form"]').trigger('submit.prevent')

    await vi.waitFor(() => {
      expect(wrapper.find('[data-testid="login-error"]').text()).toContain('Invalid API key')
    })

    await wrapper.find('[data-testid="demo-tab-btn"]').trigger('mousedown', { button: 0 })
    await wrapper.find('[data-testid="enter-demo-btn"]').trigger('click')

    await vi.waitFor(() => {
      expect(demoSpy).toHaveBeenCalledTimes(1)
      expect(router.currentRoute.value.path).toBe('/')
    })
  })
})
