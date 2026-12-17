import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import FeedSidebar from '@/components/sidebar/FeedSidebar.vue'
import { useAuthStore } from '@/stores/auth'
import { useEntriesStore } from '@/stores/entries'
import { useSubscriptionsStore } from '@/stores/subscriptions'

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

    await wrapper.find('[data-testid="scope-starred"]').trigger('click')
    expect(setScopeSpy).toHaveBeenCalledWith({ type: 'starred' })
    expect(loadSpy).toHaveBeenCalled()
  })

  it('collapses categories and shows error indicator badge for failing feeds', async () => {
    const wrapper = mount(FeedSidebar)

    expect(wrapper.find('[data-testid="feed-error-badge-102"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="feed-item-101"]').exists()).toBe(true)

    await wrapper.find('[data-testid="category-toggle-1"]').trigger('click')
    expect(wrapper.find('[data-testid="feed-item-101"]').exists()).toBe(false)

    await wrapper.find('[data-testid="category-toggle-1"]').trigger('click')
    expect(wrapper.find('[data-testid="feed-item-101"]').exists()).toBe(true)

    await wrapper.find('[data-testid="open-settings-btn"]').trigger('click')
    expect(wrapper.emitted('openSettings')).toHaveLength(1)
  })
})
