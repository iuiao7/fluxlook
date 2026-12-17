import { type Ref, watch } from 'vue'
import { tryOnScopeDispose } from '@vueuse/core'
import type { EntryStatus } from '@/types'

/** Brief hover dwell delay (ms) to avoid marking entries read during quick cursor sweeps. */
export const HOVER_MARK_READ_DELAY_MS = 200

/**
 * Schedules marking an unread entry as read after hovering over it for `delayMs`,
 * cancelling cleanly when the pointer leaves early, the feature is toggled off, or scope disposes.
 *
 * @param enabled - Reactive toggle controlling hover-mark-read behavior.
 * @param onMarkRead - Callback invoked with the hovered entry ID once the dwell elapses.
 * @param delayMs - Hover dwell duration in milliseconds (defaults to `200`).
 */
export function useHoverMarkRead(
  enabled: Ref<boolean>,
  onMarkRead: (entryId: number) => void,
  delayMs = HOVER_MARK_READ_DELAY_MS,
) {
  let timerId: ReturnType<typeof setTimeout> | null = null
  let pendingEntryId: number | null = null

  /** Cancels any pending hover timer without firing `onMarkRead`. */
  function clearPending(): void {
    if (timerId !== null) {
      clearTimeout(timerId)
      timerId = null
    }
    pendingEntryId = null
  }

  /**
   * Starts a dwell timer when the pointer enters an unread entry row.
   */
  function handleHoverEnter(entryId: number, status: EntryStatus): void {
    if (!enabled.value || status !== 'unread') return
    if (pendingEntryId === entryId && timerId !== null) return

    clearPending()
    pendingEntryId = entryId
    timerId = setTimeout(() => {
      const targetId = pendingEntryId
      timerId = null
      pendingEntryId = null
      if (enabled.value && targetId !== null) {
        onMarkRead(targetId)
      }
    }, delayMs)
  }

  /**
   * Cancels the dwell timer if the pointer leaves the same entry before `delayMs` elapses.
   */
  function handleHoverLeave(entryId: number): void {
    if (pendingEntryId === entryId) {
      clearPending()
    }
  }

  watch(enabled, (isEnabled) => {
    if (!isEnabled) {
      clearPending()
    }
  })

  tryOnScopeDispose(clearPending)

  return {
    handleHoverEnter,
    handleHoverLeave,
    clearPending,
  }
}
