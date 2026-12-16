import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { ApiError, createReaderApi, type ReaderApi } from '@/api'
import type { AuthCredentials, MinifluxUser } from '@/types'
import { readStorage, removeStorage, writeStorage } from '@/utils/storage'
import { useEntriesStore } from './entries'
import { useSubscriptionsStore } from './subscriptions'

const AUTH_STORAGE_KEY = 'fluxbook:auth'

/**
 * Pinia store managing Miniflux connection credentials, authentication mode
 * (Token / Basic / Demo), and active `ReaderApi` client instance.
 */
export const useAuthStore = defineStore('auth', () => {
  const credentials = ref<AuthCredentials | null>(null)
  const user = ref<MinifluxUser | null>(null)
  const serverVersion = ref<string>('')

  const api = computed<ReaderApi | null>(() => {
    if (!credentials.value) return null
    return createReaderApi(credentials.value)
  })

  const isAuthenticated = computed<boolean>(() => credentials.value !== null && user.value !== null)
  const isDemoMode = computed<boolean>(() => credentials.value?.mode === 'demo')

  function clearReaderCaches(): void {
    useSubscriptionsStore().resetState()
    useEntriesStore().resetState()
  }

  /**
   * Authenticates against a live Miniflux instance, verifies credentials via `/v1/me`,
   * resets any stale reader caches from prior sessions, and persists credentials.
   *
   * @param nextCreds - Token or Basic credentials.
   * @param remember - Persist across browser restarts when true.
   */
  async function login(
    nextCreds: Exclude<AuthCredentials, { mode: 'demo' }>,
    remember: boolean,
  ): Promise<void> {
    const candidateApi = createReaderApi(nextCreds)
    const [me, version] = await Promise.all([
      candidateApi.getMe(),
      candidateApi.getVersion().catch(() => ''),
    ])

    clearReaderCaches()
    credentials.value = nextCreds
    user.value = me
    serverVersion.value = version

    removeStorage(localStorage, AUTH_STORAGE_KEY)
    removeStorage(sessionStorage, AUTH_STORAGE_KEY)
    writeStorage(remember ? localStorage : sessionStorage, AUTH_STORAGE_KEY, nextCreds)
  }

  /**
   * Activates the local zero-backend Demo workspace using `MockReaderApi`.
   */
  async function enterDemoMode(): Promise<void> {
    const demoCreds: AuthCredentials = { mode: 'demo', serverUrl: 'demo://local' }
    const demoApi = createReaderApi(demoCreds)
    const [me, version] = await Promise.all([demoApi.getMe(), demoApi.getVersion()])

    clearReaderCaches()
    credentials.value = demoCreds
    user.value = me
    serverVersion.value = version

    removeStorage(localStorage, AUTH_STORAGE_KEY)
    writeStorage(sessionStorage, AUTH_STORAGE_KEY, demoCreds)
  }

  /**
   * Attempts to restore a previously saved session from `sessionStorage` or `localStorage`.
   * Only wipes saved credentials when Miniflux explicitly rejects them (`401 Unauthorized`),
   * preserving credentials across transient network/server outages.
   *
   * @returns `true` if session restoration succeeded.
   */
  async function restoreSession(): Promise<boolean> {
    if (isAuthenticated.value) return true

    const saved =
      readStorage<AuthCredentials | null>(sessionStorage, AUTH_STORAGE_KEY, null) ??
      readStorage<AuthCredentials | null>(localStorage, AUTH_STORAGE_KEY, null)

    if (!saved) return false

    try {
      const candidateApi = createReaderApi(saved)
      const [me, version] = await Promise.all([
        candidateApi.getMe(),
        candidateApi.getVersion().catch(() => ''),
      ])
      credentials.value = saved
      user.value = me
      serverVersion.value = version
      return true
    } catch (error) {
      if (error instanceof ApiError && error.isUnauthorized) {
        logout()
      }
      return false
    }
  }

  /**
   * Clears in-memory session + reader caches and removes persisted credentials from Web Storage.
   */
  function logout(): void {
    clearReaderCaches()
    credentials.value = null
    user.value = null
    serverVersion.value = ''
    removeStorage(localStorage, AUTH_STORAGE_KEY)
    removeStorage(sessionStorage, AUTH_STORAGE_KEY)
  }

  return {
    credentials,
    user,
    serverVersion,
    api,
    isAuthenticated,
    isDemoMode,
    login,
    enterDemoMode,
    restoreSession,
    logout,
  }
})
