import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { usePreferencesStore } from '@/stores/preferences'

describe('usePreferencesStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('exports and imports JSON settings cleanly and rejects malformed JSON', () => {
    const prefs = usePreferencesStore()
    prefs.typography.fontSize = 19
    prefs.reading.deduplicateMode = 'title'
    prefs.setViewModeForScope('unread', 'card')

    const exported = prefs.exportSettingsJson()

    const freshPinia = createPinia()
    setActivePinia(freshPinia)
    const restored = usePreferencesStore()
    const ok = restored.importSettingsJson(exported)

    expect(ok).toBe(true)
    expect(restored.typography.fontSize).toBe(19)
    expect(restored.reading.deduplicateMode).toBe('title')
    expect(restored.getViewModeForScope({ type: 'unread' })).toBe('card')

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
