import type { MinifluxCategory } from '@/types'

/**
 * Normalizes a persisted category-ID array into unique positive integers,
 * optionally filtering against a set of currently valid category IDs.
 *
 * @param rawOrder - Unvalidated list of category IDs (e.g. from localStorage or JSON import).
 * @param validIds - Optional allow-list of existing category IDs.
 * @returns Deduplicated array of valid positive integer category IDs.
 */
export function sanitizeCategoryOrder(
  rawOrder: readonly unknown[],
  validIds?: ReadonlySet<number>,
): number[] {
  const seen = new Set<number>()
  const result: number[] = []

  for (const item of rawOrder) {
    if (typeof item !== 'number' || !Number.isInteger(item) || item <= 0) continue
    if (validIds && !validIds.has(item)) continue
    if (seen.has(item)) continue
    seen.add(item)
    result.push(item)
  }

  return result
}

/**
 * Sorts server-provided categories according to a local `categoryOrder` ID list.
 *
 * - Categories present in `order` are placed first in their saved order.
 * - Newly created or unknown categories not in `order` follow in their original server order.
 * - Deleted/missing IDs present in `order` are safely ignored.
 *
 * @param categories - Authoritative category list from Miniflux.
 * @param order - Locally persisted preferred category ID order.
 * @returns New sorted array without mutating inputs.
 */
export function sortCategoriesByOrder(
  categories: readonly MinifluxCategory[],
  order: readonly number[],
): MinifluxCategory[] {
  if (categories.length <= 1 || order.length === 0) {
    return [...categories]
  }

  const rankById = new Map<number, number>()
  order.forEach((id, index) => {
    if (!rankById.has(id)) {
      rankById.set(id, index)
    }
  })

  const known: MinifluxCategory[] = []
  const unknown: MinifluxCategory[] = []

  for (const category of categories) {
    if (rankById.has(category.id)) {
      known.push(category)
    } else {
      unknown.push(category)
    }
  }

  known.sort((a, b) => rankById.get(a.id)! - rankById.get(b.id)!)
  return [...known, ...unknown]
}

/**
 * Computes a new category ID order after moving `draggedId` before or after `targetId`.
 *
 * @param orderedIds - Current ordered category IDs.
 * @param draggedId - ID of the dragged category.
 * @param targetId - ID of the drop target category.
 * @param position - Whether to insert `'before'` or `'after'` the target.
 * @returns Updated ordered ID array.
 */
export function reorderIdsByTarget(
  orderedIds: readonly number[],
  draggedId: number,
  targetId: number,
  position: 'before' | 'after',
): number[] {
  if (draggedId === targetId) return [...orderedIds]
  if (!orderedIds.includes(draggedId) || !orderedIds.includes(targetId)) {
    return [...orderedIds]
  }

  const withoutDragged = orderedIds.filter((id) => id !== draggedId)
  const targetIndex = withoutDragged.indexOf(targetId)
  if (targetIndex === -1) return [...orderedIds]

  const insertIndex = position === 'before' ? targetIndex : targetIndex + 1
  const next = [...withoutDragged]
  next.splice(insertIndex, 0, draggedId)
  return next
}
