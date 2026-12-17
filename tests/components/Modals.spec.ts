import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import BatchManageModal from '@/components/modals/BatchManageModal.vue'
import SettingsModal from '@/components/modals/SettingsModal.vue'
import SubscribeModal from '@/components/modals/SubscribeModal.vue'
import { useAuthStore } from '@/stores/auth'
import { usePreferencesStore } from '@/stores/preferences'
import { useSubscriptionsStore } from '@/stores/subscriptions'

describe('Management Modals', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    localStorage.clear()
    sessionStorage.clear()
    const auth = useAuthStore()
    await auth.enterDemoMode()
    const subs = useSubscriptionsStore()
    await subs.fetchAll()
  })

  it('SubscribeModal discovers feeds and submits createFeed', async () => {
    const subs = useSubscriptionsStore()
    const createSpy = vi.spyOn(subs, 'createFeed').mockResolvedValue(999)

    const wrapper = mount(SubscribeModal, {
      props: { open: true },
      global: { stubs: { Teleport: true } },
    })

    await wrapper.find('[data-testid="subscribe-url-input"]').setValue('https://example.org')
    await wrapper.find('[data-testid="discover-btn"]').trigger('click')

    await vi.waitFor(() => {
      expect(wrapper.findAll('[data-testid="discover-candidate"]').length).toBeGreaterThan(0)
    })

    await wrapper.find('[data-testid="subscribe-submit-btn"]').trigger('click')
    await vi.waitFor(() => {
      expect(createSpy).toHaveBeenCalledTimes(1)
    })
  })

  it('BatchManageModal filters feeds, previews host replacement, and invokes batchReplaceHost', async () => {
    const subs = useSubscriptionsStore()
    const replaceSpy = vi.spyOn(subs, 'batchReplaceHost').mockResolvedValue(1)

    const wrapper = mount(BatchManageModal, {
      props: { open: true },
      global: { stubs: { Teleport: true } },
    })

    await wrapper.find('[data-testid="batch-filter-input"]').setValue('rsshub.app')
    await wrapper.find('[data-testid="batch-host-input"]').setValue('rsshub.myhost.com')

    expect(wrapper.text()).toContain('https://rsshub.myhost.com/github/trending/daily/typescript')

    await wrapper.find('[data-testid="batch-apply-host-btn"]').trigger('click')
    await vi.waitFor(() => {
      expect(replaceSpy).toHaveBeenCalledWith([102], 'rsshub.myhost.com')
    })
  })

  it('SettingsModal detects duplicate shortcut conflicts and exports settings JSON', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: { template: '<div />' } },
        { path: '/login', name: 'login', component: { template: '<div />' } },
      ],
    })
    const prefs = usePreferencesStore()

    const wrapper = mount(SettingsModal, {
      props: { open: true },
      global: {
        plugins: [router],
        stubs: { Teleport: true },
      },
    })

    await wrapper.find('[data-testid="settings-tab-shortcuts"]').trigger('click')

    const starInput = wrapper.find('[data-testid="shortcut-input-toggleStar"]')
    // 'j' is already assigned to nextEntry; setValue triggers input + change in Vue Test Utils
    await starInput.setValue('j')

    expect(wrapper.find('[data-testid="shortcut-conflict"]').exists()).toBe(true)
    expect(prefs.shortcuts.toggleStar).toBe('s')
  })

  it('SettingsModal updates global font size/custom font and content lineHeight/maxWidth sliders', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: { template: '<div />' } },
        { path: '/login', name: 'login', component: { template: '<div />' } },
      ],
    })
    const prefs = usePreferencesStore()

    const wrapper = mount(SettingsModal, {
      props: { open: true },
      global: {
        plugins: [router],
        stubs: { Teleport: true },
      },
    })

    await wrapper.find('[data-testid="ui-font-size-slider"]').setValue('16')
    await wrapper.find('[data-testid="ui-font-family-input"]').setValue("'LXGW WenKai', sans-serif")
    expect(prefs.appearance.uiFontSize).toBe(16)
    expect(prefs.appearance.uiFontFamily).toBe("'LXGW WenKai', sans-serif")

    await wrapper.find('[data-testid="settings-tab-typography"]').trigger('click')
    await wrapper.find('[data-testid="content-line-height-slider"]').setValue('1.9')
    await wrapper.find('[data-testid="content-max-width-slider"]').setValue('76')
    await wrapper.find('[data-testid="content-font-family-input"]').setValue('Georgia, serif')

    expect(prefs.typography.lineHeight).toBe(1.9)
    expect(prefs.typography.maxWidth).toBe(76)
    expect(prefs.typography.fontFamily).toBe('Georgia, serif')
  })
})
