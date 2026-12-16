import { computed, watchEffect } from 'vue'
import { tryOnScopeDispose, usePreferredDark } from '@vueuse/core'
import { usePreferencesStore } from '@/stores/preferences'

/**
 * Synchronizes `preferencesStore.theme` (`light` | `dark` | `system`) with
 * `document.documentElement` (`data-theme` attribute and `.dark` class).
 */
export function useTheme() {
  const preferencesStore = usePreferencesStore()
  const systemPrefersDark = usePreferredDark()

  const resolvedTheme = computed<'light' | 'dark'>(() => {
    if (preferencesStore.theme === 'system') {
      return systemPrefersDark.value ? 'dark' : 'light'
    }
    return preferencesStore.theme
  })

  const stop = watchEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    const isDark = resolvedTheme.value === 'dark'
    root.dataset.theme = resolvedTheme.value
    root.classList.toggle('dark', isDark)
  })

  tryOnScopeDispose(stop)

  return {
    resolvedTheme,
    themePreference: computed(() => preferencesStore.theme),
  }
}
