import { type Ref, watch } from 'vue'
import { tryOnScopeDispose } from '@vueuse/core'

/**
 * Observes entry list elements inside `containerRef` and triggers `onMarkIds`
 * when an entry exits above the container's top viewport edge while `enabled` is true.
 *
 * @param containerRef - Scrollable list container element ref.
 * @param enabled - Reactive toggle controlling auto-mark-read behavior.
 * @param onMarkIds - Callback invoked with entry IDs to mark as read.
 */
export function useAutoMarkRead(
  containerRef: Ref<HTMLElement | null>,
  enabled: Ref<boolean>,
  onMarkIds: (ids: number[]) => void,
) {
  let observer: IntersectionObserver | null = null
  const elementToId = new WeakMap<Element, number>()
  const observedElements = new Set<Element>()

  function teardown(): void {
    observer?.disconnect()
    observer = null
  }

  function ensureObserver(): void {
    if (observer || typeof IntersectionObserver === 'undefined' || !containerRef.value) {
      return
    }
    const root = containerRef.value
    observer = new IntersectionObserver(
      (entries) => {
        if (!enabled.value) return
        const rootTop = root.getBoundingClientRect().top
        const scrolledPastIds: number[] = []

        for (const ioEntry of entries) {
          if (!ioEntry.isIntersecting && ioEntry.boundingClientRect.top < rootTop) {
            const id = elementToId.get(ioEntry.target)
            if (id !== undefined) {
              scrolledPastIds.push(id)
            }
          }
        }

        if (scrolledPastIds.length > 0) {
          onMarkIds(scrolledPastIds)
        }
      },
      { root, threshold: 0 },
    )

    for (const el of observedElements) {
      observer.observe(el)
    }
  }

  watch(
    containerRef,
    (nextContainer) => {
      teardown()
      if (nextContainer) {
        ensureObserver()
      }
    },
    { immediate: true },
  )

  /**
   * Registers or unregisters an entry DOM element for scroll-past observation.
   */
  function observeEntry(el: HTMLElement | null, entryId: number): void {
    if (!el) return
    elementToId.set(el, entryId)
    observedElements.add(el)
    ensureObserver()
    observer?.observe(el)
  }

  tryOnScopeDispose(() => {
    teardown()
    observedElements.clear()
  })

  return {
    observeEntry,
  }
}
