/**
 * Safe Web Storage (localStorage / sessionStorage) JSON helpers.
 */

/**
 * Reads and parses a JSON value from the provided Storage object.
 * Returns `fallback` if the key does not exist or parsing fails.
 *
 * @param storage - Browser Storage instance (`localStorage` or `sessionStorage`).
 * @param key - Storage key name.
 * @param fallback - Default value returned when absent or invalid.
 * @returns Parsed value or fallback.
 */
export function readStorage<T>(storage: Storage, key: string, fallback: T): T {
  try {
    const raw = storage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

/**
 * Serializes and writes a value to the provided Storage object.
 * Silently ignores quota or privacy-mode errors so UI stays responsive.
 *
 * @param storage - Browser Storage instance.
 * @param key - Storage key name.
 * @param value - Serializable value to persist.
 */
export function writeStorage<T>(storage: Storage, key: string, value: T): void {
  try {
    storage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota or restricted context errors
  }
}

/**
 * Removes a key from the provided Storage object safely.
 *
 * @param storage - Browser Storage instance.
 * @param key - Storage key name.
 */
export function removeStorage(storage: Storage, key: string): void {
  try {
    storage.removeItem(key)
  } catch {
    // Ignore restricted context errors
  }
}
