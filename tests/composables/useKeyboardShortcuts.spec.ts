import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'
import { useKeyboardShortcuts } from '@/composables/useKeyboardShortcuts'

describe('useKeyboardShortcuts', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('dispatches mapped handlers and ignores keydown when typing in inputs or blocked', async () => {
    const nextSpy = vi.fn()
    const blocked = ref(false)

    const Host = defineComponent({
      setup() {
        useKeyboardShortcuts({ nextEntry: nextSpy }, blocked)
        return {}
      },
      template: '<div><input class="search-box" /><div class="editable" contenteditable></div><div v-if="showDialog" role="dialog" aria-modal="true"></div></div>',
      props: ['showDialog'],
    })

    const wrapper = mount(Host, { attachTo: document.body })

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }))
    expect(nextSpy).toHaveBeenCalledTimes(1)

    // Should ignore while focused in an input element
    const inputEl = wrapper.find('.search-box').element as HTMLInputElement
    inputEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }))
    expect(nextSpy).toHaveBeenCalledTimes(1)

    // Should ignore when Ctrl/Meta modifier is held
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', ctrlKey: true, bubbles: true }))
    expect(nextSpy).toHaveBeenCalledTimes(1)

    // Should ignore while focused in a bare contenteditable element
    const editableEl = wrapper.find('.editable').element as HTMLElement
    editableEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }))
    expect(nextSpy).toHaveBeenCalledTimes(1)

    // Should ignore during IME composition
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', isComposing: true, bubbles: true }))
    expect(nextSpy).toHaveBeenCalledTimes(1)

    // Should ignore when modal/block flag is active OR any [aria-modal="true"] is mounted
    blocked.value = true
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }))
    expect(nextSpy).toHaveBeenCalledTimes(1)

    blocked.value = false
    await wrapper.setProps({ showDialog: true })
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }))
    expect(nextSpy).toHaveBeenCalledTimes(1)

    wrapper.unmount()
  })
})
