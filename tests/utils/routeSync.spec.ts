import { describe, expect, it } from 'vitest'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import {
  buildRouteLocationFromState,
  parseEntryIdFromRoute,
  parseFiltersFromRoute,
  parseScopeFromRoute,
} from '@/utils/routeSync'

function mockRoute(overrides: Partial<RouteLocationNormalizedLoaded>): RouteLocationNormalizedLoaded {
  return {
    path: '/unread',
    name: 'scope-unread',
    params: {},
    query: {},
    hash: '',
    fullPath: '/unread',
    matched: [],
    meta: { scopeType: 'unread' },
    redirectedFrom: undefined,
    ...overrides,
  }
}

describe('routeSync', () => {
  it('parses scopes, entryId, and query filters from routes', () => {
    const feedRoute = mockRoute({
      path: '/feed/101',
      params: { categoryId: '', feedId: '101' },
      query: { entry: '1005', q: 'pinia', status: 'all', date: '7d', dir: 'asc' },
      meta: { scopeType: 'feed' },
    })

    const scope = parseScopeFromRoute(feedRoute)
    expect(scope).toEqual({ type: 'feed', feedId: 101 })
    expect(parseEntryIdFromRoute(feedRoute)).toBe(1005)
    expect(parseFiltersFromRoute(feedRoute, scope, 'desc')).toEqual({
      status: 'all',
      search: 'pinia',
      dateRange: '7d',
      direction: 'asc',
    })

    const catRoute = mockRoute({
      path: '/category/2',
      params: { categoryId: '2' },
      meta: { scopeType: 'category' },
    })
    expect(parseScopeFromRoute(catRoute)).toEqual({ type: 'category', categoryId: 2 })

    const fallbackRoute = mockRoute({
      path: '/',
      meta: {},
    })
    expect(parseScopeFromRoute(fallbackRoute)).toEqual({ type: 'all' })
  })

  it('serializes scope, entryId, and non-default filters cleanly', () => {
    expect(
      buildRouteLocationFromState(
        { type: 'feed', feedId: 101 },
        1002,
        { status: 'unread', search: '', dateRange: 'all', direction: 'desc' },
      ),
    ).toEqual({
      path: '/feed/101',
      query: { entry: '1002' },
    })

    expect(
      buildRouteLocationFromState(
        { type: 'starred' },
        null,
        { status: 'unread', search: 'vue', dateRange: '30d', direction: 'asc' },
      ),
    ).toEqual({
      path: '/starred',
      query: { q: 'vue', status: 'unread', date: '30d', dir: 'asc' },
    })
  })
})
