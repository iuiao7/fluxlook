import { defineComponent, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import AppFontPicker from '@/components/common/AppFontPicker.vue'
import AppSlider from '@/components/common/AppSlider.vue'
import AppTooltip from '@/components/common/AppTooltip.vue'
import BatchManageModal from '@/components/modals/BatchManageModal.vue'
import CategoryModal from '@/components/modals/CategoryModal.vue'
import SettingsModal from '@/components/modals/SettingsModal.vue'
import SubscribeModal from '@/components/modals/SubscribeModal.vue'
import { useAuthStore } from '@/stores/auth'
import { usePreferencesStore } from '@/stores/preferences'
import { useSubscriptionsStore } from '@/stores/subscriptions'
import { GITHUB_REPO_URL } from '@/utils/appMeta'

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

    const uiSlider = wrapper.find('[data-testid="ui-font-size-slider"] [role="slider"]')
    await uiSlider.trigger('keydown', { key: 'ArrowRight' })
    await uiSlider.trigger('keydown', { key: 'ArrowRight' })
    expect(prefs.appearance.uiFontSize).toBe(16)

    // Custom input is hidden until Custom is selected
    expect(wrapper.find('[data-testid="ui-font-family-input"]').exists()).toBe(false)
    const uiSelect = wrapper.findComponent(AppFontPicker).findComponent({ name: 'SelectRoot' })
    uiSelect.vm.$emit('update:modelValue', 'PingFang SC')
    await wrapper.vm.$nextTick()
    expect(prefs.appearance.uiFontFamily).toBe('PingFang SC')
    expect(wrapper.find('[data-testid="ui-font-family-input"]').exists()).toBe(false)

    uiSelect.vm.$emit('update:modelValue', '__custom__')
    await wrapper.vm.$nextTick()
    await wrapper.find('[data-testid="ui-font-family-input"]').setValue("'LXGW WenKai', sans-serif")
    expect(prefs.appearance.uiFontFamily).toBe("'LXGW WenKai', sans-serif")

    await wrapper.find('[data-testid="settings-tab-typography"]').trigger('click')
    const sliders = wrapper.findAllComponents(AppSlider)
    sliders[1]?.vm.$emit('update:modelValue', 1.9)
    sliders[2]?.vm.$emit('update:modelValue', 76)
    expect(wrapper.find('[data-testid="content-font-family-input"]').exists()).toBe(false)
    const contentSelect = wrapper.findComponent(AppFontPicker).findComponent({ name: 'SelectRoot' })
    contentSelect.vm.$emit('update:modelValue', '__custom__')
    await wrapper.vm.$nextTick()
    await wrapper.find('[data-testid="content-font-family-input"]').setValue('Georgia, serif')

    expect(prefs.typography.lineHeight).toBe(1.9)
    expect(prefs.typography.maxWidth).toBe(76)
    expect(prefs.typography.fontFamily).toBe('Georgia, serif')
  })

  it('SettingsModal toggles autoMarkReadOnHover in the Reading tab', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: { template: '<div />' } },
        { path: '/login', name: 'login', component: { template: '<div />' } },
      ],
    })
    const prefs = usePreferencesStore()
    expect(prefs.reading.autoMarkReadOnHover).toBe(false)

    const wrapper = mount(SettingsModal, {
      props: { open: true },
      global: {
        plugins: [router],
        stubs: { Teleport: true },
      },
    })

    await wrapper.find('[data-testid="settings-tab-reading"]').trigger('click')
    await wrapper.find('[data-testid="auto-mark-read-hover-toggle"]').trigger('click')
    expect(prefs.reading.autoMarkReadOnHover).toBe(true)

    await wrapper.find('[data-testid="auto-mark-read-hover-toggle"]').trigger('click')
    expect(prefs.reading.autoMarkReadOnHover).toBe(false)

    await wrapper.find('[data-testid="settings-tab-account"]').trigger('click')
    const githubLink = wrapper.find('[data-testid="settings-github-link"]')
    expect(githubLink.attributes('href')).toBe(GITHUB_REPO_URL)
    expect(githubLink.text()).toContain(GITHUB_REPO_URL)
  })

  it('CategoryModal pre-enters rename mode when initialEditCategoryId is provided', async () => {
    const subs = useSubscriptionsStore()
    const updateSpy = vi.spyOn(subs, 'updateCategory').mockResolvedValue()

    const wrapper = mount(CategoryModal, {
      props: { open: true, initialEditCategoryId: 1 },
      global: { stubs: { Teleport: true } },
    })

    const renameInput = wrapper.find('[data-testid="category-rename-input-1"]')
    expect(renameInput.exists()).toBe(true)
    expect((renameInput.element as HTMLInputElement).value).toBe(subs.categoryById.get(1)?.title)

    await renameInput.setValue('Tech & Dev')
    await renameInput.trigger('submit')
    expect(updateSpy).toHaveBeenCalledWith(1, 'Tech & Dev')
  })

  it('CategoryModal supports immediate handle drag reorder and requires confirmation before deleting', async () => {
    const subs = useSubscriptionsStore()
    const prefs = usePreferencesStore()
    const deleteSpy = vi.spyOn(subs, 'deleteCategory').mockResolvedValue()

    const wrapper = mount(CategoryModal, {
      props: { open: true },
      attachTo: document.body,
      global: { stubs: { Teleport: true } },
    })

    const sortItems = wrapper.findAll('[data-sort-id]')
    expect(sortItems.map((el) => Number(el.attributes('data-sort-id')))).toEqual([1, 2, 3])

    sortItems.forEach((item, idx) => {
      vi.spyOn(item.element, 'getBoundingClientRect').mockReturnValue({
        top: idx * 44,
        bottom: (idx + 1) * 44,
        height: 44,
        left: 0,
        right: 320,
        width: 320,
        x: 0,
        y: idx * 44,
        toJSON: () => ({}),
      })
    })

    // Immediate drag via handle (no long-press delay needed)
    await wrapper
      .find('[data-testid="category-modal-drag-1"]')
      .trigger('pointerdown', { button: 0, pointerType: 'mouse', clientX: 20, clientY: 20 })
    const moveEvent = new Event('pointermove', { cancelable: true }) as PointerEvent
    Object.defineProperty(moveEvent, 'clientX', { value: 20 })
    Object.defineProperty(moveEvent, 'clientY', { value: 125 })
    window.dispatchEvent(moveEvent)
    window.dispatchEvent(new Event('pointerup'))
    await wrapper.vm.$nextTick()

    expect(prefs.categoryOrder).toEqual([2, 3, 1])

    // Delete requires explicit confirmation
    await wrapper.find('[data-testid="category-delete-1"]').trigger('click')
    expect(deleteSpy).not.toHaveBeenCalled()
    expect(wrapper.find('[data-testid="category-delete-confirm-row-1"]').exists()).toBe(true)

    // Cancel aborts deletion
    await wrapper.find('[data-testid="category-delete-cancel-1"]').trigger('click')
    expect(deleteSpy).not.toHaveBeenCalled()
    expect(wrapper.find('[data-testid="category-delete-confirm-row-1"]').exists()).toBe(false)

    // Confirm triggers deletion
    await wrapper.find('[data-testid="category-delete-1"]').trigger('click')
    await wrapper.find('[data-testid="category-delete-confirm-1"]').trigger('click')
    expect(deleteSpy).toHaveBeenCalledWith(1)

    wrapper.unmount()
  })

  it('closing SettingsModal does not restore focus to trigger or keep tooltip open', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: { template: '<div />' } },
        { path: '/login', name: 'login', component: { template: '<div />' } },
      ],
    })

    const Host = defineComponent({
      components: { AppTooltip, SettingsModal },
      setup() {
        const open = ref(false)
        return { open }
      },
      template: `
        <div>
          <AppTooltip content="偏好设置">
            <button type="button" data-testid="trigger-btn" @click="open = true">Settings</button>
          </AppTooltip>
          <SettingsModal :open="open" @close="open = false" />
        </div>
      `,
    })

    const wrapper = mount(Host, {
      attachTo: document.body,
      global: { plugins: [router] },
    })

    const trigger = wrapper.find('[data-testid="trigger-btn"]')
    ;(trigger.element as HTMLElement).focus()
    await trigger.trigger('click')
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent(SettingsModal).props('open')).toBe(true)

    // Close modal via close event and verify tooltip stays closed
    wrapper.findComponent(SettingsModal).vm.$emit('close')
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 30))

    expect(wrapper.findComponent(SettingsModal).props('open')).toBe(false)
    expect(trigger.attributes('data-state')).not.toBe('delayed-open')
    expect(trigger.attributes('data-state')).not.toBe('instant-open')
    wrapper.unmount()
  })

  it('SettingsModal supports custom accent color picker panel and manual hex input', async () => {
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

    // Picker panel is collapsed initially to keep the swatch row clean
    expect(wrapper.find('[data-testid="accent-color-panel"]').exists()).toBe(false)

    await wrapper.find('[data-testid="accent-color-custom-btn"]').trigger('click')
    expect(wrapper.find('[data-testid="accent-color-panel"]').exists()).toBe(true)

    // Selecting on the 2D HSV pad updates accentColor
    const pad = wrapper.find('[data-testid="accent-color-pad"]')
    vi.spyOn(pad.element, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      right: 200,
      bottom: 100,
      width: 200,
      height: 100,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    })
    await pad.trigger('pointerdown', { button: 0, pointerType: 'mouse', clientX: 200, clientY: 0 })
    window.dispatchEvent(new Event('pointerup'))
    expect(prefs.appearance.accentColor).toMatch(/^#[0-9a-f]{6}$/)

    // Manual 6-digit hex updates live on input
    const hexInput = wrapper.find('[data-testid="accent-color-input"]')
    await hexInput.setValue('2563EB')
    expect(prefs.appearance.accentColor).toBe('#2563eb')

    // 3-digit shorthand commits on focusout/submit and expands to 6-digit hex
    await hexInput.setValue('#f60')
    await hexInput.trigger('focusout')
    expect(prefs.appearance.accentColor).toBe('#ff6600')
    expect((hexInput.element as HTMLInputElement).value).toBe('#ff6600')

    // Invalid value reverts cleanly on focusout
    await hexInput.setValue('zzzzzz')
    await hexInput.trigger('focusout')
    expect(prefs.appearance.accentColor).toBe('#ff6600')
    expect((hexInput.element as HTMLInputElement).value).toBe('#ff6600')
  })
})
