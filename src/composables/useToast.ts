import { ref } from 'vue'

export type ToastType = 'info' | 'success' | 'error'

export interface ToastMessage {
  id: number
  type: ToastType
  text: string
}

const toasts = ref<ToastMessage[]>([])
let nextToastId = 1

/**
 * Global lightweight reactive toast notification queue.
 */
export function useToast() {
  /**
   * Pushes a toast notification that auto-dismisses after `durationMs`.
   */
  function showToast(text: string, type: ToastType = 'info', durationMs = 3200): void {
    const id = nextToastId++
    toasts.value.push({ id, type, text })
    if (durationMs > 0) {
      setTimeout(() => dismissToast(id), durationMs)
    }
  }

  /** Removes a toast immediately by ID. */
  function dismissToast(id: number): void {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  return {
    toasts,
    showToast,
    dismissToast,
  }
}
