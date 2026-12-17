import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'
import { HOVER_MARK_READ_DELAY_MS, useHoverMarkRead } from '@/composables/useHoverMarkRead'

describe('useHoverMarkRead', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('marks an unread entry as read after the hover dwell delay and cancels on early leave', () => {
    const onMarkRead = vi.fn()
    const enabled = ref(true)

    const Host = defineComponent({
      setup() {
        return useHoverMarkRead(enabled, onMarkRead)
      },
      template: '<div />',
    })

    const wrapper = mount(Host)
    const vm = wrapper.vm as unknown as {
      handleHoverEnter: (id: number, status: 'unread' | 'read') => void
      handleHoverLeave: (id: number) => void
    }

    // Read entries are ignored
    vm.handleHoverEnter(10, 'read')
    vi.advanceTimersByTime(HOVER_MARK_READ_DELAY_MS)
    expect(onMarkRead).not.toHaveBeenCalled()

    // Leaving before delay cancels marking read
    vm.handleHoverEnter(11, 'unread')
    vi.advanceTimersByTime(HOVER_MARK_READ_DELAY_MS - 50)
    vm.handleHoverLeave(11)
    vi.advanceTimersByTime(100)
    expect(onMarkRead).not.toHaveBeenCalled()

    // Dwelling full delay marks entry read
    vm.handleHoverEnter(12, 'unread')
    vi.advanceTimersByTime(HOVER_MARK_READ_DELAY_MS)
    expect(onMarkRead).toHaveBeenCalledTimes(1)
    expect(onMarkRead).toHaveBeenCalledWith(12)

    // Disabling mid-hover cancels pending timer
    vm.handleHoverEnter(13, 'unread')
    enabled.value = false
    vi.advanceTimersByTime(HOVER_MARK_READ_DELAY_MS)
    expect(onMarkRead).toHaveBeenCalledTimes(1)

    wrapper.unmount()
  })

  it('clears pending hover timers on scope dispose', () => {
    const onMarkRead = vi.fn()
    const enabled = ref(true)

    const Host = defineComponent({
      setup() {
        return useHoverMarkRead(enabled, onMarkRead)
      },
      template: '<div />',
    })

    const wrapper = mount(Host)
    const vm = wrapper.vm as unknown as {
      handleHoverEnter: (id: number, status: 'unread' | 'read') => void
    }

    vm.handleHoverEnter(99, 'unread')
    wrapper.unmount()
    vi.advanceTimersByTime(HOVER_MARK_READ_DELAY_MS)
    expect(onMarkRead).not.toHaveBeenCalled()
  })
})
