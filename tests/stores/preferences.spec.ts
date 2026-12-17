import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { usePreferencesStore } from '@/stores/preferences'
import { resolveFontFamilyCss } from '@/utils/fonts'

describe('usePreferencesStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('exports and imports appearance and typography settings cleanly and rejects malformed JSON', () => {
    const prefs = usePreferencesStore()
    prefs.appearance.uiFontSize = 16
    prefs.appearance.uiFontFamily = "'LXGW WenKai', sans-serif"
    prefs.typography.fontSize = 19
    prefs.typography.lineHeight = 1.85
    prefs.typography.maxWidth = 74
    prefs.typography.fontFamily = 'Georgia, serif'
    prefs.reading.deduplicateMode = 'title'
    prefs.reading.autoMarkReadOnHover = true
    prefs.setCategoryOrder([3, 1, 3, -5, 2])

    const exported = prefs.exportSettingsJson()

    const freshPinia = createPinia()
    setActivePinia(freshPinia)
    const restored = usePreferencesStore()
    expect(restored.reading.autoMarkReadOnHover).toBe(false)
    const ok = restored.importSettingsJson(exported)

    expect(ok).toBe(true)
    expect(restored.appearance.uiFontSize).toBe(16)
    expect(restored.appearance.uiFontFamily).toBe("'LXGW WenKai', sans-serif")
    expect(restored.typography.fontSize).toBe(19)
    expect(restored.typography.lineHeight).toBe(1.85)
    expect(restored.typography.maxWidth).toBe(74)
    expect(restored.typography.fontFamily).toBe('Georgia, serif')
    expect(restored.reading.deduplicateMode).toBe('title')
    expect(restored.reading.autoMarkReadOnHover).toBe(true)
    expect(restored.categoryOrder).toEqual([3, 1, 2])

    restored.resetCategoryOrder()
    expect(restored.categoryOrder).toEqual([])
    expect(resolveFontFamilyCss(restored.appearance.uiFontFamily)).toBe("'LXGW WenKai', sans-serif")
    expect(resolveFontFamilyCss('PingFang SC')).toBe("'PingFang SC', sans-serif")

    expect(restored.importSettingsJson('{not-valid-json')).toBe(false)
  })

  it('resets customized shortcuts back to defaults', () => {
    const prefs = usePreferencesStore()
    prefs.shortcuts.toggleRead = 'x'
    expect(prefs.shortcuts.toggleRead).toBe('x')

    prefs.resetShortcuts()
    expect(prefs.shortcuts.toggleRead).toBe('m')
  })
})
