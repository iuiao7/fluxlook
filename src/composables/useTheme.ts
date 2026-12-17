import { computed, watchEffect } from 'vue'
import { tryOnScopeDispose, usePreferredDark } from '@vueuse/core'
import { usePreferencesStore } from '@/stores/preferences'
import { resolveFontFamilyCss } from '@/utils/fonts'

/**
 * Synchronizes `preferencesStore.theme`, global UI font family, and global root font size
 * with `document.documentElement` (`data-theme`, `.dark`, `--font-ui`, and `fontSize`).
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
    root.style.setProperty(
      '--font-ui',
      resolveFontFamilyCss(preferencesStore.appearance.uiFontFamily, 'system'),
    )
    root.style.fontSize = `${preferencesStore.appearance.uiFontSize}px`
  })

  tryOnScopeDispose(stop)

  return {
    resolvedTheme,
    themePreference: computed(() => preferencesStore.theme),
  }
}
