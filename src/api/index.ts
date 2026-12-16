import type { AuthCredentials } from '@/types'
import { MinifluxClient } from './client'
import { createAuthEndpoints } from './endpoints/auth'
import { createCategoryEndpoints } from './endpoints/categories'
import { createEntryEndpoints } from './endpoints/entries'
import { createFeedEndpoints } from './endpoints/feeds'
import { createIntegrationEndpoints } from './endpoints/integrations'
import { createOpmlEndpoints } from './endpoints/opml'
import { MockReaderApi } from './mock/mockClient'
import type { ReaderApi } from './types'

export { ApiError, MinifluxClient, normalizeBaseUrl } from './client'
export type { ReaderApi } from './types'

/**
 * Factory creating a `ReaderApi` instance for either a live Miniflux server
 * or the built-in local Demo workspace.
 *
 * @param credentials - Active authentication credentials.
 * @returns Concrete `ReaderApi` implementation.
 */
export function createReaderApi(credentials: AuthCredentials): ReaderApi {
  if (credentials.mode === 'demo') {
    return new MockReaderApi()
  }

  const client = new MinifluxClient(credentials)
  return {
    ...createAuthEndpoints(client),
    ...createCategoryEndpoints(client),
    ...createFeedEndpoints(client),
    ...createEntryEndpoints(client),
    ...createOpmlEndpoints(client),
    ...createIntegrationEndpoints(client),
  }
}
