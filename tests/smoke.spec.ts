import { describe, expect, it } from 'vitest'

describe('workspace toolchain', () => {
  it('runs vitest with happy-dom', () => {
    expect(typeof document).toBe('object')
  })
})
