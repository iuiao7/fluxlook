import type { AuthCredentials } from '@/types'

/** Default HTTP timeout in milliseconds for Miniflux API calls. */
const DEFAULT_TIMEOUT_MS = 20_000

/**
 * Typed HTTP error thrown when a Miniflux API call returns a non-2xx response or fails network validation.
 */
export class ApiError extends Error {
  /** HTTP status code (0 for network/abort failures). */
  public readonly status: number

  /** True when the server rejected credentials (`401 Unauthorized`). */
  public readonly isUnauthorized: boolean

  /**
   * Creates an ApiError instance.
   *
   * @param status - HTTP status code.
   * @param message - Human-readable error explanation.
   */
  public constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.isUnauthorized = status === 401
  }
}

/**
 * Normalizes a user-provided Miniflux base URL or reverse-proxy prefix.
 * Trims whitespace, removes trailing slashes, and strips any accidental `/v1` suffix.
 *
 * @param rawUrl - Raw URL or relative path entered by the user.
 * @returns Clean base URL ready for `/v1/...` concatenation.
 */
export function normalizeBaseUrl(rawUrl: string): string {
  let normalized = rawUrl.trim().replace(/\/+$/, '')
  if (normalized.endsWith('/v1')) {
    normalized = normalized.slice(0, -3).replace(/\/+$/, '')
  }
  return normalized
}

/**
 * Encodes UTF-8 credentials safely into Base64 for HTTP Basic Authentication.
 */
function encodeBasicCredentials(username: string, password: string): string {
  const bytes = new TextEncoder().encode(`${username}:${password}`)
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary)
}

/**
 * Serializes a flat parameter dictionary into a query string (skipping `undefined` values).
 *
 * @param params - Key-value query parameters.
 * @returns Query string starting with `?`, or empty string if no parameters are set.
 */
export function buildQueryString(params: Record<string, string | number | boolean | undefined>): string {
  const searchParams = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      searchParams.set(key, String(value))
    }
  }
  const encoded = searchParams.toString()
  return encoded ? `?${encoded}` : ''
}

/** Optional per-request options for `MinifluxClient.request`. */
export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  rawBody?: string
  contentType?: string
  responseType?: 'json' | 'text' | 'void'
  signal?: AbortSignal
  timeoutMs?: number
}

/**
 * Low-level HTTP transport wrapping Fetch with Miniflux authentication headers,
 * timeout management, and consistent `ApiError` extraction.
 */
export class MinifluxClient {
  private readonly baseUrl: string
  private readonly authHeaders: Record<string, string>

  /**
   * Constructs a Miniflux HTTP client bound to specific credentials.
   *
   * @param credentials - Token or Basic authentication credentials.
   */
  public constructor(credentials: Exclude<AuthCredentials, { mode: 'demo' }>) {
    this.baseUrl = normalizeBaseUrl(credentials.serverUrl)
    if (credentials.mode === 'token') {
      this.authHeaders = { 'X-Auth-Token': credentials.token.trim() }
    } else {
      const encoded = encodeBasicCredentials(credentials.username, credentials.password)
      this.authHeaders = { Authorization: `Basic ${encoded}` }
    }
  }

  /**
   * Executes an authenticated HTTP request against a Miniflux `/v1/*` path.
   *
   * @param path - Endpoint path beginning with `/v1/...`.
   * @param options - Optional HTTP method, payload, and abort/timeout configuration.
   * @returns Parsed JSON/text payload or `undefined` for `void` responses.
   */
  public async request<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
    const {
      method = 'GET',
      body,
      rawBody,
      contentType = 'application/json',
      responseType = 'json',
      signal,
      timeoutMs = DEFAULT_TIMEOUT_MS,
    } = options

    const controller = new AbortController()
    let timedOut = false
    const timeoutId = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, timeoutMs)

    const onExternalAbort = () => controller.abort()
    if (signal) {
      if (signal.aborted) {
        clearTimeout(timeoutId)
        throw new DOMException('Aborted', 'AbortError')
      }
      signal.addEventListener('abort', onExternalAbort, { once: true })
    }

    const headers = new Headers(this.authHeaders)
    let serializedBody: string | undefined

    if (rawBody !== undefined) {
      serializedBody = rawBody
      headers.set('Content-Type', contentType)
    } else if (body !== undefined) {
      serializedBody = JSON.stringify(body)
      headers.set('Content-Type', contentType)
    }

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: serializedBody,
        signal: controller.signal,
      })

      if (!response.ok) {
        let message = `HTTP ${response.status} ${response.statusText}`.trim()
        try {
          const payload = (await response.json()) as { error_message?: string }
          if (payload?.error_message) {
            message = payload.error_message
          }
        } catch {
          // Keep HTTP status fallback when body is not JSON
        }
        throw new ApiError(response.status, message)
      }

      if (responseType === 'void' || response.status === 204) {
        return undefined as T
      }
      if (responseType === 'text') {
        return (await response.text()) as T
      }
      return (await response.json()) as T
    } catch (error) {
      if (error instanceof ApiError) throw error
      if (error instanceof DOMException && error.name === 'AbortError') {
        if (timedOut) {
          throw new ApiError(0, 'Request timeout')
        }
        throw error
      }
      const message = error instanceof Error ? error.message : 'Network request failed'
      throw new ApiError(0, message)
    } finally {
      clearTimeout(timeoutId)
      signal?.removeEventListener('abort', onExternalAbort)
    }
  }
}
