import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'
import { useAutoMarkRead } from '@/composables/useAutoMarkRead'

describe('useAutoMarkRead', () => {
  it('calls onMarkIds when an unread entry scrolls past the top of the container', () => {
    let observerCallback: IntersectionObserverCallback | null = null

    const observeSpy = vi.fn()
    const unobserveSpy = vi.fn()

    class MockIntersectionObserver {
      public constructor(cb: IntersectionObserverCallback) {
        observerCallback = cb
      }
      public observe = observeSpy
      public unobserve = unobserveSpy
      public disconnect() {}
    }

    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)

    const onMarkIds = vi.fn()
    const enabled = ref(true)

    const Host = defineComponent({
      setup() {
        const containerRef = ref<HTMLElement | null>(null)
        const { observeEntry } = useAutoMarkRead(containerRef, enabled, onMarkIds)
        return { containerRef, observeEntry }
      },
      template: '<div ref="containerRef"><div data-entry-id="42" /></div>',
    })

    const wrapper = mount(Host)
    const rootEl = wrapper.element as HTMLElement
    const itemEl = wrapper.find('[data-entry-id="42"]').element as HTMLElement
    vi.spyOn(rootEl, 'getBoundingClientRect').mockReturnValue({ top: 100 } as DOMRect)

    const vm = wrapper.vm as unknown as { observeEntry: (el: HTMLElement | null, id: number) => void }
    vm.observeEntry(itemEl, 42)
    vm.observeEntry(itemEl, 42)
    expect(observeSpy).toHaveBeenCalledTimes(1)

    expect(observerCallback).not.toBeNull()
    observerCallback!(
      [
        {
          target: itemEl,
          isIntersecting: false,
          boundingClientRect: { top: 20 } as DOMRectReadOnly,
        } as unknown as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    )

    expect(onMarkIds).toHaveBeenCalledWith([42])

    enabled.value = false
    observerCallback!(
      [
        {
          target: itemEl,
          isIntersecting: false,
          boundingClientRect: { top: 10 } as DOMRectReadOnly,
        } as unknown as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    )
    expect(onMarkIds).toHaveBeenCalledTimes(1)

    vm.observeEntry(null, 42)
    expect(unobserveSpy).toHaveBeenCalledWith(itemEl)

    wrapper.unmount()
    vi.unstubAllGlobals()
  })
})
