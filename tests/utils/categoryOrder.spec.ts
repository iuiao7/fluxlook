import { describe, expect, it } from 'vitest'
import type { MinifluxCategory } from '@/types'
import {
  reorderIdsByTarget,
  sanitizeCategoryOrder,
  sortCategoriesByOrder,
} from '@/utils/categoryOrder'

function makeCategory(id: number, title: string): MinifluxCategory {
  return { id, user_id: 1, title }
}

describe('categoryOrder utilities', () => {
  it('sanitizes and deduplicates category IDs with optional valid-ID filtering', () => {
    expect(sanitizeCategoryOrder([3, '2', 3, -1, 0, 1.5, 1, 2])).toEqual([3, 1, 2])
    expect(sanitizeCategoryOrder([3, 1, 2, 99], new Set([1, 3]))).toEqual([3, 1])
  })

  it('sorts categories by local order, ignores deleted IDs, and appends newly added ones', () => {
    const serverCategories = [
      makeCategory(1, 'Tech'),
      makeCategory(2, 'Design'),
      makeCategory(3, 'Podcasts'),
      makeCategory(4, 'Science'),
    ]

    // Order references deleted ID 999 and omits newly created IDs 2 and 4
    const sorted = sortCategoriesByOrder(serverCategories, [3, 999, 1])
    expect(sorted.map((c) => c.id)).toEqual([3, 1, 2, 4])

    // Empty order preserves original server order
    expect(sortCategoriesByOrder(serverCategories, []).map((c) => c.id)).toEqual([1, 2, 3, 4])
  })

  it('reorders IDs cleanly before or after a target ID', () => {
    expect(reorderIdsByTarget([1, 2, 3, 4], 1, 3, 'before')).toEqual([2, 1, 3, 4])
    expect(reorderIdsByTarget([1, 2, 3, 4], 1, 3, 'after')).toEqual([2, 3, 1, 4])
    expect(reorderIdsByTarget([1, 2, 3, 4], 4, 2, 'before')).toEqual([1, 4, 2, 3])
    expect(reorderIdsByTarget([1, 2, 3, 4], 2, 2, 'after')).toEqual([1, 2, 3, 4])
    expect(reorderIdsByTarget([1, 2, 3], 99, 2, 'before')).toEqual([1, 2, 3])
  })
})
