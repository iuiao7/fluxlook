import type { MinifluxCategory } from '@/types'
import type { MinifluxClient } from '../client'

/**
 * Miniflux category management endpoints.
 *
 * @param client - Authenticated Miniflux HTTP client.
 */
export function createCategoryEndpoints(client: MinifluxClient) {
  return {
    /** Lists all user categories (`GET /v1/categories`). */
    getCategories(signal?: AbortSignal): Promise<MinifluxCategory[]> {
      return client.request<MinifluxCategory[]>('/v1/categories', { signal })
    },

    /** Creates a new category (`POST /v1/categories`). */
    createCategory(title: string): Promise<MinifluxCategory> {
      return client.request<MinifluxCategory>('/v1/categories', {
        method: 'POST',
        body: { title },
      })
    },

    /** Renames an existing category (`PUT /v1/categories/{id}`). */
    updateCategory(categoryId: number, title: string): Promise<MinifluxCategory> {
      return client.request<MinifluxCategory>(`/v1/categories/${categoryId}`, {
        method: 'PUT',
        body: { title },
      })
    },

    /** Deletes a category (`DELETE /v1/categories/{id}`). */
    deleteCategory(categoryId: number): Promise<void> {
      return client.request<void>(`/v1/categories/${categoryId}`, {
        method: 'DELETE',
        responseType: 'void',
      })
    },

    /** Marks all entries in a category as read (`PUT /v1/categories/{id}/mark-all-as-read`). */
    markCategoryAsRead(categoryId: number): Promise<void> {
      return client.request<void>(`/v1/categories/${categoryId}/mark-all-as-read`, {
        method: 'PUT',
        responseType: 'void',
      })
    },
  }
}
