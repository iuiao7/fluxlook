import { type Ref, unref } from 'vue'
import { useEventListener } from '@vueuse/core'
import { usePreferencesStore } from '@/stores/preferences'
import type { ShortcutAction } from '@/types'

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.isContentEditable) return true
  const editableAncestor = target.closest('[contenteditable]')
  if (editableAncestor) {
    const val = editableAncestor.getAttribute('contenteditable')?.toLowerCase()
    return val !== 'false'
  }
  return false
}

/**
 * Registers global reader keyboard shortcuts mapped from `preferencesStore.shortcuts`.
 * Automatically ignores events when focus is inside form controls, contenteditable regions,
 * IME composition, modifier keys, `isBlocked`, or any open `[aria-modal="true"]` overlay.
 *
 * @param handlers - Action handler callbacks keyed by `ShortcutAction`.
 * @param isBlocked - Reactive boolean suppressing shortcuts while overlays are open.
 */
export function useKeyboardShortcuts(
  handlers: Partial<Record<ShortcutAction, () => void>>,
  isBlocked: Ref<boolean> | boolean = false,
): void {
  const preferencesStore = usePreferencesStore()

  useEventListener(window, 'keydown', (event: KeyboardEvent) => {
    if (event.isComposing) return
    if (unref(isBlocked)) return
    if (typeof document !== 'undefined' && document.querySelector('[aria-modal="true"]') !== null) {
      return
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (isEditableElement(event.target)) return

    const pressed = event.key
    const shortcuts = preferencesStore.shortcuts

    for (const [action, binding] of Object.entries(shortcuts) as [ShortcutAction, string][]) {
      if (pressed === binding || (action === 'nextEntry' && pressed === 'ArrowDown') || (action === 'prevEntry' && pressed === 'ArrowUp')) {
        const handler = handlers[action]
        if (handler) {
          event.preventDefault()
          handler()
          return
        }
      }
    }
  })
}
