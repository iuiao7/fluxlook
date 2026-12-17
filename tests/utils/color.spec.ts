import { describe, expect, it } from 'vitest'
import { hexToHsv, hsvToHex, isLightHexColor, normalizeHexColor } from '@/utils/color'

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

  it('converts between hex and HSV cleanly', () => {
    expect(hexToHsv('#ff0000')).toEqual({ h: 0, s: 100, v: 100 })
    expect(hexToHsv('#00ff00')).toEqual({ h: 120, s: 100, v: 100 })
    expect(hexToHsv('#0000ff')).toEqual({ h: 240, s: 100, v: 100 })
    expect(hsvToHex(0, 100, 100)).toBe('#ff0000')
    expect(hsvToHex(120, 100, 100)).toBe('#00ff00')
    expect(hsvToHex(240, 100, 100)).toBe('#0000ff')
  })
})
