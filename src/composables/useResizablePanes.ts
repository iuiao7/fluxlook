import { computed, ref } from 'vue'
import { tryOnScopeDispose, useMediaQuery } from '@vueuse/core'

export type ResponsiveLayoutMode = 'desktop' | 'tablet' | 'mobile'

export interface ResizablePanesOptions {
  sidebarWidth: number
  streamWidth: number
  onUpdateSidebarWidth: (width: number) => void
  onUpdateStreamWidth: (width: number) => void
}

/**
 * Manages responsive breakpoint modes (`desktop` / `tablet` / `mobile`)
 * and pointer drag resizing for the 3-pane FluxBook workspace.
 */
export function useResizablePanes(options: ResizablePanesOptions) {
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const isTablet = useMediaQuery('(min-width: 768px) and (max-width: 1023px)')

  const layoutMode = computed<ResponsiveLayoutMode>(() => {
    if (isDesktop.value) return 'desktop'
    if (isTablet.value) return 'tablet'
    return 'mobile'
  })

  const draggingPane = ref<'sidebar' | 'stream' | null>(null)
  let startX = 0
  let startWidth = 0

  function onPointerMove(event: PointerEvent): void {
    if (!draggingPane.value) return
    const delta = event.clientX - startX
    if (draggingPane.value === 'sidebar') {
      const clamped = Math.min(360, Math.max(200, startWidth + delta))
      options.onUpdateSidebarWidth(clamped)
    } else {
      const clamped = Math.min(520, Math.max(280, startWidth + delta))
      options.onUpdateStreamWidth(clamped)
    }
  }

  function stopDrag(): void {
    draggingPane.value = null
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', stopDrag)
    }
  }

  function startResize(pane: 'sidebar' | 'stream', event: PointerEvent, currentWidth: number): void {
    event.preventDefault()
    draggingPane.value = pane
    startX = event.clientX
    startWidth = currentWidth
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', stopDrag, { once: true })
  }

  tryOnScopeDispose(stopDrag)

  return {
    layoutMode,
    draggingPane,
    startResize,
  }
}
