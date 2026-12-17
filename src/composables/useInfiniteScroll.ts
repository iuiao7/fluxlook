import { type Ref, watch } from 'vue'
import { tryOnScopeDispose } from '@vueuse/core'

export interface InfiniteScrollOptions {
  /** Pixel distance from the bottom edge at which auto-loading triggers. */
  thresholdPx?: number
}

/**
 * Automatically invokes `onLoadMore` when a scrollable container reaches near its bottom edge,
 * combining a `checkNearBottom` scroll handler with an `IntersectionObserver` bottom sentinel.
 *
 * @param containerRef - Scrollable list container element ref.
 * @param sentinelRef - Bottom sentinel element rendered while more items exist.
 * @param canLoadMore - Reactive guard (`hasMore && !isLoading && !error`).
 * @param onLoadMore - Callback invoked to fetch the next page.
 * @param options - Optional threshold configuration.
 */
export function useInfiniteScroll(
  containerRef: Ref<HTMLElement | null>,
  sentinelRef: Ref<HTMLElement | null>,
  canLoadMore: Ref<boolean>,
  onLoadMore: () => void,
  options: InfiniteScrollOptions = {},
) {
  const thresholdPx = options.thresholdPx ?? 80
  let observer: IntersectionObserver | null = null

  function isNearBottom(el: HTMLElement): boolean {
    if (el.scrollHeight <= 0 || el.clientHeight <= 0) return false
    return el.scrollTop + el.clientHeight >= el.scrollHeight - thresholdPx
  }

  /** Evaluates container scroll position and triggers `onLoadMore` when near the bottom. */
  function checkNearBottom(): void {
    const el = containerRef.value
    if (!el || !canLoadMore.value) return
    if (isNearBottom(el)) {
      onLoadMore()
    }
  }

  function teardownObserver(): void {
    observer?.disconnect()
    observer = null
  }

  watch(
    [containerRef, sentinelRef],
    ([root, sentinel]) => {
      teardownObserver()
      if (!root || !sentinel || typeof IntersectionObserver === 'undefined') return

      observer = new IntersectionObserver(
        (entries) => {
          if (!canLoadMore.value) return
          if (entries.some((entry) => entry.isIntersecting)) {
            onLoadMore()
          }
        },
        { root, rootMargin: `0px 0px ${thresholdPx}px 0px`, threshold: 0 },
      )
      observer.observe(sentinel)
    },
    { immediate: true, flush: 'post' },
  )

  tryOnScopeDispose(() => {
    teardownObserver()
  })

  return {
    checkNearBottom,
  }
}
