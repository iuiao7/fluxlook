import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import EntryStream from '@/components/stream/EntryStream.vue'
import { useAuthStore } from '@/stores/auth'
import { useEntriesStore } from '@/stores/entries'
import { useSubscriptionsStore } from '@/stores/subscriptions'

describe('EntryStream', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    localStorage.clear()
    sessionStorage.clear()
    const auth = useAuthStore()
    await auth.enterDemoMode()
    const subs = useSubscriptionsStore()
    await subs.fetchAll()
    const entries = useEntriesStore()
    await entries.loadEntries(true)
  })

  it('renders Folo-style list items with right-side thumbnails only when entries contain images and no view-mode switcher', () => {
    const wrapper = mount(EntryStream, {
      global: {
        stubs: {
          Teleport: true,
        },
      },
    })

    expect(wrapper.find('[data-testid="view-mode-card"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="view-mode-gallery"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-testid="entry-list-item"]').length).toBeGreaterThan(0)
    // Demo unread entries include items with images (1001, 1003) and text-only items (1002, 1005)
    expect(wrapper.findAll('[data-testid="entry-thumbnail"]').length).toBe(2)
  })

  it('dispatches search query, selects clicked entry, and confirms mark-all-read', async () => {
    const entries = useEntriesStore()
    const subs = useSubscriptionsStore()
    const setSearchSpy = vi.spyOn(entries, 'setSearch')
    const loadSpy = vi.spyOn(entries, 'loadEntries').mockResolvedValue()
    const selectSpy = vi.spyOn(entries, 'selectEntry').mockResolvedValue()
    const markAllSpy = vi.spyOn(subs, 'markScopeAsRead').mockResolvedValue()

    const wrapper = mount(EntryStream, {
      global: {
        stubs: {
          Teleport: true,
        },
      },
    })

    const searchInput = wrapper.find('[data-testid="stream-search-input"]')
    await searchInput.setValue('"vue compiler"')
    await wrapper.find('[data-testid="stream-search-form"]').trigger('submit.prevent')

    expect(setSearchSpy).toHaveBeenCalledWith('"vue compiler"')
    expect(loadSpy).toHaveBeenCalled()

    await wrapper.find('[data-testid="entry-list-item"]').trigger('click')
    expect(selectSpy).toHaveBeenCalledTimes(1)

    await wrapper.find('[data-testid="mark-all-read-btn"]').trigger('click')
    expect(markAllSpy).not.toHaveBeenCalled()
    expect(wrapper.find('[data-testid="mark-all-confirm-btn"]').exists()).toBe(true)

    await wrapper.find('[data-testid="mark-all-confirm-btn"]').trigger('click')
    expect(markAllSpy).toHaveBeenCalledTimes(1)
  })
})
