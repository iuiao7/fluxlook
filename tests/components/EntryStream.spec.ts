import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import EntryStream from '@/components/stream/EntryStream.vue'
import { HOVER_MARK_READ_DELAY_MS } from '@/composables/useHoverMarkRead'
import { useAuthStore } from '@/stores/auth'
import { useEntriesStore } from '@/stores/entries'
import { usePreferencesStore } from '@/stores/preferences'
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

  it('marks unread entry read on hover only when autoMarkReadOnHover is enabled', async () => {
    vi.useFakeTimers()
    try {
      const entries = useEntriesStore()
      const prefs = usePreferencesStore()
      const markIdsSpy = vi.spyOn(entries, 'markIdsAsRead').mockResolvedValue(true)

      const wrapper = mount(EntryStream, {
        global: {
          stubs: {
            Teleport: true,
          },
        },
      })

      const firstItem = wrapper.find('[data-testid="entry-list-item"]')
      const firstId = Number(firstItem.attributes('data-entry-id'))

      // Disabled by default
      await firstItem.trigger('mouseenter')
      vi.advanceTimersByTime(HOVER_MARK_READ_DELAY_MS)
      expect(markIdsSpy).not.toHaveBeenCalled()

      // Enable hover mark read
      prefs.reading.autoMarkReadOnHover = true
      await firstItem.trigger('mouseenter')
      vi.advanceTimersByTime(HOVER_MARK_READ_DELAY_MS)
      expect(markIdsSpy).toHaveBeenCalledTimes(1)
      expect(markIdsSpy).toHaveBeenCalledWith([firstId])
    } finally {
      vi.useRealTimers()
    }
  })

  it('toggles between unread-only and all entries via the top header toggle button', async () => {
    const entries = useEntriesStore()
    const loadSpy = vi.spyOn(entries, 'loadEntries').mockResolvedValue()

    const wrapper = mount(EntryStream, {
      global: {
        stubs: {
          Teleport: true,
        },
      },
    })

    const toggleBtn = wrapper.find('[data-testid="toggle-unread-btn"]')
    expect(entries.activeScope).toEqual({ type: 'all' })
    expect(toggleBtn.attributes('aria-pressed')).toBe('false')

    // Clicking in all scope switches status filter to unread
    await toggleBtn.trigger('click')
    expect(entries.filters.status).toBe('unread')
    expect(toggleBtn.attributes('aria-pressed')).toBe('true')

    // Clicking again restores status filter to all
    await toggleBtn.trigger('click')
    expect(entries.filters.status).toBe('all')
    expect(toggleBtn.attributes('aria-pressed')).toBe('false')

    // From unread scope -> switches to all scope
    entries.setScope({ type: 'unread' })
    await toggleBtn.trigger('click')
    expect(entries.activeScope).toEqual({ type: 'all' })
    expect(entries.filters.status).toBe('all')
    expect(loadSpy).toHaveBeenCalledTimes(3)
  })

  it('auto-loads next page when scrolling near the bottom of the stream', async () => {
    const entries = useEntriesStore()
    entries.total = entries.rawItems.length + 10
    const loadSpy = vi.spyOn(entries, 'loadEntries').mockResolvedValue()

    const wrapper = mount(EntryStream, {
      global: {
        stubs: {
          Teleport: true,
        },
      },
    })

    const scrollEl = wrapper.find('[data-testid="entry-stream-scroll"]').element as HTMLElement
    Object.defineProperty(scrollEl, 'clientHeight', { value: 400, configurable: true })
    Object.defineProperty(scrollEl, 'scrollHeight', { value: 1200, configurable: true })
    Object.defineProperty(scrollEl, 'scrollTop', { value: 740, configurable: true })

    await wrapper.find('[data-testid="entry-stream-scroll"]').trigger('scroll')
    expect(loadSpy).toHaveBeenCalledWith(false)

    // Does not trigger duplicate load while already loading
    loadSpy.mockClear()
    entries.isLoading = true
    await wrapper.find('[data-testid="entry-stream-scroll"]').trigger('scroll')
    expect(loadSpy).not.toHaveBeenCalled()
  })

  it('resets scroll position to top and pauses auto-mark-read on refresh', async () => {
    const observerCallbacks: IntersectionObserverCallback[] = []
    class MockIntersectionObserver {
      public constructor(cb: IntersectionObserverCallback) {
        observerCallbacks.push(cb)
      }
      public observe() {}
      public unobserve() {}
      public disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)

    try {
      const entries = useEntriesStore()
      const prefs = usePreferencesStore()
      prefs.reading.autoMarkReadOnScroll = true
      const markIdsSpy = vi.spyOn(entries, 'markIdsAsRead').mockResolvedValue(true)

      const wrapper = mount(EntryStream, {
        global: {
          stubs: {
            Teleport: true,
          },
        },
      })

      const scrollEl = wrapper.find('[data-testid="entry-stream-scroll"]').element as HTMLElement
      vi.spyOn(scrollEl, 'getBoundingClientRect').mockReturnValue({ top: 100 } as DOMRect)
      scrollEl.scrollTop = 480

      await wrapper.find('[data-testid="stream-refresh-btn"]').trigger('click')
      expect(scrollEl.scrollTop).toBe(0)

      // Even if IntersectionObserver fires during refresh DOM replacement, entries are not marked read
      const observedItemEl = wrapper.find('[data-entry-id]').element.parentElement as HTMLElement
      observerCallbacks[0]?.(
        [
          {
            target: observedItemEl,
            isIntersecting: false,
            boundingClientRect: { top: 20 } as DOMRectReadOnly,
          } as unknown as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      )
      expect(markIdsSpy).not.toHaveBeenCalled()

      await vi.waitFor(() => {
        expect(entries.isLoading).toBe(false)
      })
      expect(scrollEl.scrollTop).toBe(0)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
