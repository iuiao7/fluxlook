import { setupIcons } from '@/utils/icons'

setupIcons()

/**
 * Vitest global test setup ensuring clean Web Storage across Node 26 + happy-dom.
 */
function createMemoryStorage(): Storage {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.get(key) ?? null
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null
    },
    removeItem(key: string) {
      store.delete(key)
    },
    setItem(key: string, value: string) {
      store.set(key, String(value))
    },
  }
}

function ensureStorage(name: 'localStorage' | 'sessionStorage'): void {
  try {
    const existing = globalThis[name]
    if (existing && typeof existing.getItem === 'function') {
      return
    }
  } catch {
    // Node 26 throws or returns undefined when --localstorage-file is unset
  }

  const memoryStorage = createMemoryStorage()
  Object.defineProperty(globalThis, name, {
    value: memoryStorage,
    configurable: true,
    writable: true,
  })
  if (typeof window !== 'undefined') {
    Object.defineProperty(window, name, {
      value: memoryStorage,
      configurable: true,
      writable: true,
    })
  }
}

ensureStorage('localStorage')
ensureStorage('sessionStorage')
