import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import FeedSidebar from '@/components/sidebar/FeedSidebar.vue'
import { DEFAULT_LONG_PRESS_MS } from '@/composables/useLongPressReorder'
import { useAuthStore } from '@/stores/auth'
import { useEntriesStore } from '@/stores/entries'
import { usePreferencesStore } from '@/stores/preferences'
import { useSubscriptionsStore } from '@/stores/subscriptions'
import { GITHUB_REPO_URL } from '@/utils/appMeta'

describe('FeedSidebar', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    localStorage.clear()
    sessionStorage.clear()
    const auth = useAuthStore()
    await auth.enterDemoMode()
    const subs = useSubscriptionsStore()
    await subs.fetchAll()
  })

  it('renders built-in scopes with total unread count and updates active scope on click', async () => {
    const entries = useEntriesStore()
    const setScopeSpy = vi.spyOn(entries, 'setScope')
    const loadSpy = vi.spyOn(entries, 'loadEntries').mockResolvedValue()

    const wrapper = mount(FeedSidebar)

    expect(wrapper.find('[data-testid="scope-unread"]').text()).toContain('4')

    const githubLink = wrapper.find('[data-testid="sidebar-github-link"]')
    expect(githubLink.attributes('href')).toBe(GITHUB_REPO_URL)
    expect(githubLink.attributes('rel')).toBe('noopener noreferrer')

    await wrapper.find('[data-testid="scope-starred"]').trigger('click')
    expect(setScopeSpy).toHaveBeenCalledWith({ type: 'starred' })
    expect(loadSpy).toHaveBeenCalled()
  })

  it('collapses all categories by default and supports single and bulk expand/collapse', async () => {
    const subs = useSubscriptionsStore()
    const wrapper = mount(FeedSidebar)

    // All categories start collapsed by default
    expect(subs.categories.length).toBeGreaterThan(1)
    expect(wrapper.find('[data-testid="feed-item-101"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="feed-item-201"]').exists()).toBe(false)

    const toggleAllBtn = wrapper.find('[data-testid="toggle-all-categories-btn"]')
    expect(toggleAllBtn.attributes('aria-expanded')).toBe('false')

    // Single category toggle expands only that category and reveals error badge
    await wrapper.find('[data-testid="category-toggle-1"]').trigger('click')
    expect(wrapper.find('[data-testid="feed-item-101"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="feed-error-badge-102"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="feed-item-201"]').exists()).toBe(false)
    expect(toggleAllBtn.attributes('aria-expanded')).toBe('false')

    // Clicking toggle-all when partially expanded expands every remaining category
    await toggleAllBtn.trigger('click')
    expect(wrapper.find('[data-testid="feed-item-101"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="feed-item-201"]').exists()).toBe(true)
    expect(toggleAllBtn.attributes('aria-expanded')).toBe('true')

    // Clicking toggle-all when all expanded collapses every category
    await toggleAllBtn.trigger('click')
    expect(wrapper.find('[data-testid="feed-item-101"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="feed-item-201"]').exists()).toBe(false)
    expect(toggleAllBtn.attributes('aria-expanded')).toBe('false')

    await wrapper.find('[data-testid="open-settings-btn"]').trigger('click')
    expect(wrapper.emitted('openSettings')).toHaveLength(1)

    await wrapper.find('[data-testid="manage-categories-btn"]').trigger('click')
    expect(wrapper.emitted('openCategories')).toHaveLength(1)

    const entries = useEntriesStore()
    const setScopeSpy = vi.spyOn(entries, 'setScope')
    await wrapper.find('[data-testid="category-edit-1"]').trigger('click')
    expect(wrapper.emitted('editCategory')?.[0]?.[0]).toMatchObject({ id: 1 })
    expect(setScopeSpy).not.toHaveBeenCalled()
  })

  it('reorders categories only after long-press drag, saves locally, and supports reset', async () => {
    vi.useFakeTimers()
    try {
      const prefs = usePreferencesStore()
      const entries = useEntriesStore()
      const setScopeSpy = vi.spyOn(entries, 'setScope')
      const wrapper = mount(FeedSidebar, { attachTo: document.body })

      expect(wrapper.find('[data-testid="category-sort-hint"]').exists()).toBe(true)

      const sortItems = wrapper.findAll('[data-sort-id]')
      expect(sortItems.map((el) => Number(el.attributes('data-sort-id')))).toEqual([1, 2, 3])

      // Mock vertical bounding rects for deterministic drop-target calculation
      sortItems.forEach((item, idx) => {
        vi.spyOn(item.element, 'getBoundingClientRect').mockReturnValue({
          top: idx * 40,
          bottom: (idx + 1) * 40,
          height: 40,
          left: 0,
          right: 200,
          width: 200,
          x: 0,
          y: idx * 40,
          toJSON: () => ({}),
        })
      })

      const firstHeader = wrapper.find('[data-testid="category-header-1"]')
      await firstHeader.trigger('pointerdown', { button: 0, pointerType: 'mouse', clientX: 50, clientY: 20 })

      // Releasing before the hold threshold does not enter drag mode
      vi.advanceTimersByTime(DEFAULT_LONG_PRESS_MS - 50)
      window.dispatchEvent(new Event('pointerup'))
      expect(prefs.categoryOrder).toEqual([])

      // Holding past threshold enters drag mode and moving below item 3 drops after it
      await firstHeader.trigger('pointerdown', { button: 0, pointerType: 'mouse', clientX: 50, clientY: 20 })
      vi.advanceTimersByTime(DEFAULT_LONG_PRESS_MS + 20)
      await wrapper.vm.$nextTick()

      const moveEvent = new Event('pointermove', { cancelable: true }) as PointerEvent
      Object.defineProperty(moveEvent, 'clientX', { value: 50 })
      Object.defineProperty(moveEvent, 'clientY', { value: 115 })
      window.dispatchEvent(moveEvent)
      await wrapper.vm.$nextTick()

      expect(wrapper.find('[data-testid="category-drop-indicator-after"]').exists()).toBe(true)

      window.dispatchEvent(new Event('pointerup'))
      await wrapper.vm.$nextTick()

      expect(prefs.categoryOrder).toEqual([2, 3, 1])
      expect(
        wrapper.findAll('[data-sort-id]').map((el) => Number(el.attributes('data-sort-id'))),
      ).toEqual([2, 3, 1])

      // Synthetic click immediately following drop is suppressed
      await firstHeader.trigger('click')
      expect(setScopeSpy).not.toHaveBeenCalled()

      // Reset order button restores server order
      await wrapper.find('[data-testid="reset-category-order-btn"]').trigger('click')
      expect(prefs.categoryOrder).toEqual([])
      expect(
        wrapper.findAll('[data-sort-id]').map((el) => Number(el.attributes('data-sort-id'))),
      ).toEqual([1, 2, 3])

      wrapper.unmount()
    } finally {
      vi.useRealTimers()
    }
  })
})
