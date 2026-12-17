import { computed, onBeforeUnmount, ref, type Ref } from 'vue'
import { reorderIdsByTarget } from '@/utils/categoryOrder'

export const DEFAULT_LONG_PRESS_MS = 280
export const DEFAULT_MOVE_TOLERANCE_PX = 6

export interface DropTarget {
  id: number
  position: 'before' | 'after'
}

export interface LongPressReorderOptions {
  /** Hold duration in milliseconds before drag mode activates. */
  holdDelayMs?: number
  /** Pointer movement threshold in pixels that cancels an unactivated hold. */
  moveTolerancePx?: number
}

/**
 * Enables vertical drag-and-drop reordering triggered only after a long-press hold,
 * keeping normal clicks and scroll gestures completely unobstructed.
 *
 * @param containerRef - Container element holding `[data-sort-id]` item wrappers.
 * @param orderedIds - Reactive list of item IDs matching current visual order.
 * @param onReorder - Callback invoked on drop when item order actually changed.
 * @param options - Optional hold delay and move tolerance overrides.
 */
export function useLongPressReorder(
  containerRef: Ref<HTMLElement | null>,
  orderedIds: Ref<number[]>,
  onReorder: (nextIds: number[]) => void,
  options: LongPressReorderOptions = {},
) {
  const holdDelayMs = options.holdDelayMs ?? DEFAULT_LONG_PRESS_MS
  const moveTolerancePx = options.moveTolerancePx ?? DEFAULT_MOVE_TOLERANCE_PX

  const draggingId = ref<number | null>(null)
  const dropTarget = ref<DropTarget | null>(null)
  const isDragging = computed(() => draggingId.value !== null)

  let holdTimer: ReturnType<typeof setTimeout> | null = null
  let clickResetTimer: ReturnType<typeof setTimeout> | null = null
  let pendingId: number | null = null
  let startX = 0
  let startY = 0
  let latestY = 0
  let suppressNextClick = false

  function clearHoldTimer(): void {
    if (holdTimer !== null) {
      clearTimeout(holdTimer)
      holdTimer = null
    }
  }

  function detachWindowListeners(): void {
    if (typeof window === 'undefined') return
    window.removeEventListener('pointermove', handleWindowPointerMove)
    window.removeEventListener('pointerup', handleWindowPointerUp)
    window.removeEventListener('pointercancel', handleWindowPointerCancel)
  }

  function resetDragState(): void {
    clearHoldTimer()
    detachWindowListeners()
    pendingId = null
    draggingId.value = null
    dropTarget.value = null
  }

  function resolveDropTarget(clientY: number): DropTarget | null {
    const container = containerRef.value
    if (!container) return null

    const items = Array.from(container.querySelectorAll<HTMLElement>('[data-sort-id]'))
      .map((el) => ({
        id: Number(el.dataset.sortId),
        rect: el.getBoundingClientRect(),
      }))
      .filter((entry) => Number.isInteger(entry.id) && entry.id > 0)

    if (items.length === 0) return null

    for (const item of items) {
      const midpoint = item.rect.top + item.rect.height / 2
      if (clientY <= midpoint) {
        return { id: item.id, position: 'before' }
      }
    }

    const last = items[items.length - 1]!
    return { id: last.id, position: 'after' }
  }

  function handleWindowPointerMove(event: PointerEvent): void {
    latestY = event.clientY

    if (draggingId.value === null) {
      const distance = Math.hypot(event.clientX - startX, event.clientY - startY)
      if (distance > moveTolerancePx) {
        resetDragState()
      }
      return
    }

    if (event.cancelable) {
      event.preventDefault()
    }
    dropTarget.value = resolveDropTarget(event.clientY)
  }

  function handleWindowPointerUp(): void {
    if (draggingId.value !== null) {
      const currentDraggingId = draggingId.value
      const target = dropTarget.value

      // Suppress the synthetic click event fired right after releasing a drag gesture
      suppressNextClick = true
      if (clickResetTimer !== null) clearTimeout(clickResetTimer)
      clickResetTimer = setTimeout(() => {
        suppressNextClick = false
        clickResetTimer = null
      }, 60)

      if (target) {
        const nextIds = reorderIdsByTarget(
          orderedIds.value,
          currentDraggingId,
          target.id,
          target.position,
        )
        const changed =
          nextIds.length === orderedIds.value.length &&
          nextIds.some((id, idx) => id !== orderedIds.value[idx])
        if (changed) {
          onReorder(nextIds)
        }
      }
    }

    resetDragState()
  }

  function handleWindowPointerCancel(): void {
    resetDragState()
  }

  /**
   * Starts watching a pointer press for a long-press drag gesture on item `id`.
   */
  function handlePointerDown(id: number, event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (orderedIds.value.length <= 1) return

    const targetEl = event.target as HTMLElement | null
    if (targetEl?.closest('[data-no-drag]')) return

    resetDragState()
    pendingId = id
    startX = event.clientX
    startY = event.clientY
    latestY = event.clientY

    if (typeof window !== 'undefined') {
      window.addEventListener('pointermove', handleWindowPointerMove)
      window.addEventListener('pointerup', handleWindowPointerUp)
      window.addEventListener('pointercancel', handleWindowPointerCancel)
    }

    if (holdDelayMs <= 0) {
      draggingId.value = id
      dropTarget.value = resolveDropTarget(latestY) ?? { id, position: 'before' }
      return
    }

    holdTimer = setTimeout(() => {
      if (pendingId !== id) return
      draggingId.value = id
      dropTarget.value = resolveDropTarget(latestY) ?? { id, position: 'before' }
    }, holdDelayMs)
  }

  /**
   * Returns `true` once if the preceding interaction was a completed drag gesture,
   * allowing click handlers to skip accidental item activation on drop.
   */
  function consumeSuppressedClick(): boolean {
    if (!suppressNextClick) return false
    suppressNextClick = false
    if (clickResetTimer !== null) {
      clearTimeout(clickResetTimer)
      clickResetTimer = null
    }
    return true
  }

  onBeforeUnmount(() => {
    resetDragState()
    if (clickResetTimer !== null) {
      clearTimeout(clickResetTimer)
      clickResetTimer = null
    }
  })

  return {
    draggingId,
    dropTarget,
    isDragging,
    handlePointerDown,
    consumeSuppressedClick,
  }
}
