import { computed, watchEffect } from 'vue'
import { tryOnScopeDispose, usePreferredDark } from '@vueuse/core'
import { usePreferencesStore } from '@/stores/preferences'
import { resolveFontFamilyCss } from '@/utils/fonts'

/**
 * Synchronizes `preferencesStore.theme`, global UI font family, `--ui-font-size`,
 * Tailwind `--text-*` scale tokens, and brand accent color on `document.documentElement`
 * without mutating root `html` `font-size` so Tailwind `rem` layout spacing stays proportional.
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
    const uiSize = preferencesStore.appearance.uiFontSize
    const scale = uiSize / 14
    root.style.setProperty('--ui-font-size', `${uiSize}px`)
    root.style.setProperty('--ui-font-scale', scale.toFixed(4))
    root.style.setProperty('--text-xs', `${(12 * scale).toFixed(2)}px`)
    root.style.setProperty('--text-sm', `${(14 * scale).toFixed(2)}px`)
    root.style.setProperty('--text-base', `${(16 * scale).toFixed(2)}px`)
    root.style.setProperty('--text-lg', `${(18 * scale).toFixed(2)}px`)
    root.style.setProperty('--text-2xl', `${(24 * scale).toFixed(2)}px`)

    const accent = preferencesStore.appearance.accentColor || '#ff5c00'
    root.style.setProperty('--primary', accent)
    root.style.setProperty('--sidebar-primary', accent)
    root.style.setProperty('--ring', accent)
    root.style.setProperty('--sidebar-ring', accent)
    root.style.setProperty('--brand', accent)
  })

  tryOnScopeDispose(stop)

  return {
    resolvedTheme,
    themePreference: computed(() => preferencesStore.theme),
  }
}
