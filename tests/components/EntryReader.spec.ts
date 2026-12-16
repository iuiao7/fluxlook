import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import EntryReader from '@/components/reader/EntryReader.vue'
import { useAuthStore } from '@/stores/auth'
import { useEntriesStore } from '@/stores/entries'
import { useSubscriptionsStore } from '@/stores/subscriptions'

describe('EntryReader', () => {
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

  it('renders empty state when no entry is selected', () => {
    const wrapper = mount(EntryReader, {
      global: { stubs: { Teleport: true } },
    })
    expect(wrapper.find('[data-testid="reader-empty"]').exists()).toBe(true)
  })

  it('renders sanitized article content, fetches full content, and opens ImageLightbox on image click', async () => {
    const entries = useEntriesStore()
    const fetchSpy = vi.spyOn(entries, 'fetchFullContent')

    // Entry 1001 contains an image and a code block
    await entries.selectEntry(1001)

    const wrapper = mount(EntryReader, {
      global: { stubs: { Teleport: true } },
    })

    expect(wrapper.find('[data-testid="reader-title"]').text()).toContain('Vue 3.5')
    expect(wrapper.find('[data-testid="reader-reading-time"]').exists()).toBe(true)

    await wrapper.find('[data-testid="fetch-full-btn"]').trigger('click')
    expect(fetchSpy).toHaveBeenCalledWith(1001, true)

    const img = wrapper.find('.flux-prose img')
    expect(img.exists()).toBe(true)
    await img.trigger('click')
    expect(wrapper.find('[data-testid="image-lightbox"]').exists()).toBe(true)

    await wrapper.find('[data-testid="lightbox-close-btn"]').trigger('click')
    expect(wrapper.find('[data-testid="image-lightbox"]').exists()).toBe(false)
  })

  it('renders native audio controls when an audio enclosure is attached', async () => {
    const entries = useEntriesStore()
    entries.setScope({ type: 'all' })
    await entries.loadEntries(true)
    await entries.selectEntry(1004)

    const wrapper = mount(EntryReader, {
      global: { stubs: { Teleport: true } },
    })

    expect(wrapper.find('[data-testid="enclosure-audio"]').exists()).toBe(true)
  })
})
