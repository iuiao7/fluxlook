import { describe, expect, it } from 'vitest'
import { useI18n } from '@/composables/useI18n'

describe('useI18n', () => {
  it('defaults to zh-CN and switches reactively to en-US with parameter interpolation', () => {
    const { locale, setLocale, t } = useI18n()
    setLocale('zh-CN')
    expect(locale.value).toBe('zh-CN')
    expect(t('common.minutesRead', { count: 4 })).toContain('4')

    setLocale('en-US')
    expect(locale.value).toBe('en-US')
    expect(t('common.minutesRead', { count: 4 })).toBe('4 min read')

    setLocale('zh-CN')
  })
})
