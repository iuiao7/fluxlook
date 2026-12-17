import type { LocationQueryRaw, RouteLocationNormalizedLoaded } from 'vue-router'
import type {
  DateRangeFilter,
  ScopeTarget,
  SortDirection,
  StreamFilters,
  StreamStatusFilter,
} from '@/types'

function defaultStatusForScope(scope: ScopeTarget): StreamStatusFilter {
  if (scope.type === 'unread') return 'unread'
  if (scope.type === 'history') return 'read'
  if (scope.type === 'all' || scope.type === 'starred') return 'all'
  return 'unread'
}

/**
 * Parses the active `ScopeTarget` from the current Vue Router location.
 * Defaults to `{ type: 'unread' }` when no specific scope route matches.
 */
export function parseScopeFromRoute(route: RouteLocationNormalizedLoaded): ScopeTarget {
  const scopeMeta = route.meta.scopeType as string | undefined
  if (scopeMeta === 'all' || scopeMeta === 'unread' || scopeMeta === 'starred' || scopeMeta === 'history') {
    return { type: scopeMeta }
  }
  if (scopeMeta === 'category') {
    const id = Number(route.params.categoryId)
    if (Number.isInteger(id) && id > 0) {
      return { type: 'category', categoryId: id }
    }
  }
  if (scopeMeta === 'feed') {
    const id = Number(route.params.feedId)
    if (Number.isInteger(id) && id > 0) {
      return { type: 'feed', feedId: id }
    }
  }
  return { type: 'unread' }
}

/**
 * Parses stream filters from URL query parameters, falling back to scope-appropriate defaults.
 */
export function parseFiltersFromRoute(
  route: RouteLocationNormalizedLoaded,
  scope: ScopeTarget,
  defaultDirection: SortDirection,
): StreamFilters {
  const rawSearch = typeof route.query.q === 'string' ? route.query.q : ''
  const rawStatus = typeof route.query.status === 'string' ? route.query.status : ''
  const rawDate = typeof route.query.date === 'string' ? route.query.date : ''
  const rawDir = typeof route.query.dir === 'string' ? route.query.dir : ''

  let status = defaultStatusForScope(scope)
  if (
    scope.type !== 'unread' &&
    scope.type !== 'history' &&
    (rawStatus === 'all' || rawStatus === 'unread' || rawStatus === 'read')
  ) {
    status = rawStatus
  }

  const dateRange: DateRangeFilter =
    rawDate === 'today' || rawDate === '7d' || rawDate === '30d' ? rawDate : 'all'

  const direction: SortDirection =
    rawDir === 'asc' || rawDir === 'desc' ? rawDir : defaultDirection

  return {
    status,
    search: rawSearch,
    direction,
    dateRange,
  }
}

/**
 * Parses the selected entry ID from the `?entry=<id>` query parameter, or `null` if absent/invalid.
 */
export function parseEntryIdFromRoute(route: RouteLocationNormalizedLoaded): number | null {
  const raw = typeof route.query.entry === 'string' ? route.query.entry : ''
  if (!raw) return null
  const parsed = Number(raw)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

/**
 * Serializes the active reader scope, selected entry ID, and stream filters into a clean
 * Vue Router location (`path` + `query`), omitting default query values.
 */
export function buildRouteLocationFromState(
  scope: ScopeTarget,
  entryId: number | null,
  filters: StreamFilters,
): { path: string; query: LocationQueryRaw } {
  let path = '/unread'
  if (scope.type === 'all') path = '/all'
  else if (scope.type === 'starred') path = '/starred'
  else if (scope.type === 'history') path = '/history'
  else if (scope.type === 'category') path = `/category/${scope.categoryId}`
  else if (scope.type === 'feed') path = `/feed/${scope.feedId}`

  const query: LocationQueryRaw = {}
  if (entryId !== null) {
    query.entry = String(entryId)
  }
  if (filters.search.trim()) {
    query.q = filters.search.trim()
  }
  if (
    scope.type !== 'unread' &&
    scope.type !== 'history' &&
    filters.status !== defaultStatusForScope(scope)
  ) {
    query.status = filters.status
  }
  if (filters.dateRange !== 'all') {
    query.date = filters.dateRange
  }
  if (filters.direction !== 'desc') {
    query.dir = filters.direction
  }

  return { path, query }
}
