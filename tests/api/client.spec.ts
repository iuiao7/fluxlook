import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, MinifluxClient, normalizeBaseUrl } from '@/api/client'
import { createReaderApi } from '@/api'

describe('normalizeBaseUrl', () => {
  it('strips trailing slashes and accidental /v1 suffix', () => {
    expect(normalizeBaseUrl('https://rss.example.com/')).toBe('https://rss.example.com')
    expect(normalizeBaseUrl('https://rss.example.com/v1/')).toBe('https://rss.example.com')
    expect(normalizeBaseUrl('/miniflux/')).toBe('/miniflux')
    expect(normalizeBaseUrl(' /miniflux/v1 ')).toBe('/miniflux')
  })
})

describe('MinifluxClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('injects X-Auth-Token header in token auth mode and builds /v1 URL cleanly', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: 1, username: 'shawn' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const client = new MinifluxClient({
      mode: 'token',
      serverUrl: 'https://rss.example.com/',
      token: 'secret-token',
    })

    const me = await client.request<{ id: number; username: string }>('/v1/me')
    expect(me.username).toBe('shawn')
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://rss.example.com/v1/me')
    const headers = new Headers(init.headers)
    expect(headers.get('X-Auth-Token')).toBe('secret-token')
  })

  it('injects Authorization Basic header in basic auth mode', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ version: '2.3.4' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const api = createReaderApi({
      mode: 'basic',
      serverUrl: '/miniflux',
      username: 'alice',
      password: 'pw',
    })

    const version = await api.getVersion()
    expect(version).toBe('2.3.4')
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/miniflux/v1/version')
    const headers = new Headers(init.headers)
    expect(headers.get('Authorization')).toBe(`Basic ${btoa('alice:pw')}`)
  })

  it('throws ApiError with isUnauthorized=true on 401 JSON error_message', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error_message: 'Invalid API key' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const client = new MinifluxClient({
      mode: 'token',
      serverUrl: 'https://rss.example.com',
      token: 'bad',
    })

    await expect(client.request('/v1/me')).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      message: 'Invalid API key',
      isUnauthorized: true,
    })

    const err = new ApiError(403, 'Forbidden')
    expect(err.isUnauthorized).toBe(false)
  })
})
