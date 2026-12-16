import { addCollection, type IconifyJSON } from '@iconify/vue'
import mingcuteCollection from '@iconify-json/mingcute/icons.json'

let initialized = false

/**
 * Registers the bundled MingCute icon collection offline with `@iconify/vue`
 * so self-hosted deployments never issue external Iconify CDN requests.
 */
export function setupIcons(): void {
  if (initialized) return
  addCollection(mingcuteCollection as IconifyJSON)
  initialized = true
}
