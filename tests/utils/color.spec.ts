import { describe, expect, it } from 'vitest'
import { isLightHexColor, normalizeHexColor } from '@/utils/color'

describe('color utilities', () => {
  it('normalizes 6-digit and optional 3-digit hex strings', () => {
    expect(normalizeHexColor(' #FF5C00 ')).toBe('#ff5c00')
    expect(normalizeHexColor('3b82f6')).toBe('#3b82f6')
    expect(normalizeHexColor('#f60')).toBe('#ff6600')
    expect(normalizeHexColor('abc', false)).toBeNull()
    expect(normalizeHexColor('not-a-color')).toBeNull()
  })

  it('detects perceptually light colors for icon contrast', () => {
    expect(isLightHexColor('#ffffff')).toBe(true)
    expect(isLightHexColor('#fef08a')).toBe(true)
    expect(isLightHexColor('#ff5c00')).toBe(false)
    expect(isLightHexColor('#0f172a')).toBe(false)
  })
})
