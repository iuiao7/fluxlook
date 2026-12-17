import type {
  MinifluxCategory,
  MinifluxEntry,
  MinifluxFeed,
  MinifluxUser,
} from '@/types'

/**
 * Default Miniflux user profile returned in local Demo mode.
 */
export const DEMO_USER: MinifluxUser = {
  id: 1,
  username: 'fluxlook-demo',
  is_admin: true,
  theme: 'system_sans',
  language: 'zh_CN',
  timezone: 'Asia/Shanghai',
  entry_sorting_direction: 'desc',
}

/**
 * Seed categories for Demo mode showcasing tech, design, and podcast workflows.
 */
export const DEMO_CATEGORIES: MinifluxCategory[] = [
  { id: 1, user_id: 1, title: '前端与工程' },
  { id: 2, user_id: 1, title: '视觉与摄影' },
  { id: 3, user_id: 1, title: '播客与长文' },
]

/**
 * Seed subscriptions for Demo mode (including one feed with a simulated crawl error).
 */
export function createDemoFeeds(): MinifluxFeed[] {
  return [
    {
      id: 101,
      user_id: 1,
      feed_url: 'https://blog.vuejs.org/feed.rss',
      site_url: 'https://blog.vuejs.org',
      title: 'The Vue Point',
      checked_at: '2026-12-16T10:00:00Z',
      next_check_at: '2026-12-16T11:00:00Z',
      etag_header: '',
      last_modified_header: '',
      parsing_error_message: '',
      parsing_error_count: 0,
      scraper_rules: '',
      rewrite_rules: '',
      crawler: true,
      blocklist_rules: '',
      keeplist_rules: '',
      urlrewrite_rules: '',
      user_agent: '',
      cookie: '',
      username: '',
      password: '',
      disabled: false,
      no_media_player: false,
      ignore_http_cache: false,
      allow_self_signed_certificates: false,
      fetch_via_proxy: false,
      hide_globally: false,
      apprise_service_urls: '',
      disable_http2: false,
      category: DEMO_CATEGORIES[0]!,
    },
    {
      id: 102,
      user_id: 1,
      feed_url: 'https://rsshub.app/github/trending/daily/typescript',
      site_url: 'https://github.com/trending',
      title: 'GitHub Trending · TS',
      checked_at: '2026-12-16T09:30:00Z',
      next_check_at: '2026-12-16T10:30:00Z',
      etag_header: '',
      last_modified_header: '',
      parsing_error_message: 'HTTP 502 Bad Gateway',
      parsing_error_count: 2,
      scraper_rules: '',
      rewrite_rules: '',
      crawler: false,
      blocklist_rules: '',
      keeplist_rules: '',
      urlrewrite_rules: '',
      user_agent: '',
      cookie: '',
      username: '',
      password: '',
      disabled: false,
      no_media_player: false,
      ignore_http_cache: false,
      allow_self_signed_certificates: false,
      fetch_via_proxy: false,
      hide_globally: false,
      apprise_service_urls: '',
      disable_http2: false,
      category: DEMO_CATEGORIES[0]!,
    },
    {
      id: 201,
      user_id: 1,
      feed_url: 'https://images.unsplash.com/rss',
      site_url: 'https://unsplash.com',
      title: 'Minimal Lens Journal',
      checked_at: '2026-12-16T08:00:00Z',
      next_check_at: '2026-12-16T09:00:00Z',
      etag_header: '',
      last_modified_header: '',
      parsing_error_message: '',
      parsing_error_count: 0,
      scraper_rules: '',
      rewrite_rules: '',
      crawler: false,
      blocklist_rules: '',
      keeplist_rules: '',
      urlrewrite_rules: '',
      user_agent: '',
      cookie: '',
      username: '',
      password: '',
      disabled: false,
      no_media_player: false,
      ignore_http_cache: false,
      allow_self_signed_certificates: false,
      fetch_via_proxy: false,
      hide_globally: false,
      apprise_service_urls: '',
      disable_http2: false,
      category: DEMO_CATEGORIES[1]!,
    },
    {
      id: 301,
      user_id: 1,
      feed_url: 'https://podcast.example.org/feed.xml',
      site_url: 'https://podcast.example.org',
      title: '晚风技术电台',
      checked_at: '2026-12-16T07:00:00Z',
      next_check_at: '2026-12-16T08:00:00Z',
      etag_header: '',
      last_modified_header: '',
      parsing_error_message: '',
      parsing_error_count: 0,
      scraper_rules: '',
      rewrite_rules: '',
      crawler: false,
      blocklist_rules: '',
      keeplist_rules: '',
      urlrewrite_rules: '',
      user_agent: '',
      cookie: '',
      username: '',
      password: '',
      disabled: false,
      no_media_player: false,
      ignore_http_cache: false,
      allow_self_signed_certificates: false,
      fetch_via_proxy: false,
      hide_globally: false,
      apprise_service_urls: '',
      disable_http2: false,
      category: DEMO_CATEGORIES[2]!,
    },
  ]
}

const SAMPLE_SVG_COVER_1 =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff5c00"/><stop offset="100%" stop-color="#1d1d1f"/></linearGradient></defs><rect width="800" height="450" fill="url(#g)"/><text x="50%" y="52%" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="36" font-weight="600">Vue 3.5 &amp; FluxLook</text></svg>',
  )

const SAMPLE_SVG_COVER_2 =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520"><defs><linearGradient id="g2" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#fb923c"/></linearGradient></defs><rect width="800" height="520" fill="url(#g2)"/><circle cx="580" cy="180" r="95" fill="rgba(255,255,255,0.22)"/><text x="56" y="450" fill="#fff" font-family="sans-serif" font-size="32">Morning Light Architecture</text></svg>',
  )

/**
 * Generates sample entries referencing the given demo feeds.
 */
export function createDemoEntries(feeds: MinifluxFeed[]): MinifluxEntry[] {
  const byId = new Map(feeds.map((f) => [f.id, f]))

  return [
    {
      id: 1001,
      user_id: 1,
      feed_id: 101,
      status: 'unread',
      hash: 'demo-hash-1001',
      title: '用 Vue 3.5 + TypeScript 打造静谧三栏 RSS 阅读工作台',
      url: 'https://blog.vuejs.org/posts/vue-3-5',
      comments_url: '',
      published_at: new Date(Date.now() - 18 * 60_000).toISOString(),
      created_at: new Date(Date.now() - 18 * 60_000).toISOString(),
      changed_at: new Date(Date.now() - 18 * 60_000).toISOString(),
      author: 'Evan & Flux Team',
      share_code: '',
      starred: true,
      reading_time: 4,
      enclosures: null,
      tags: ['Vue', 'Architecture'],
      feed: byId.get(101),
      content: `
        <p>优秀的阅读器应当像一张干净的桌面：把信息噪音挡在外面，只留下专注与排版秩序。</p>
        <img src="${SAMPLE_SVG_COVER_1}" alt="Vue 3.5 Architecture" />
        <h2>核心分层原则</h2>
        <p>在 <strong>FluxLook</strong> 中，所有 Miniflux API 响应都经过严格的类型约束，并通过 <code>DOMPurify</code> 清洗后再进入阅读画布<sup class="flux-footnote-ref"><a href="#fn-1">[1]</a></sup>。</p>
        <pre><code class="language-typescript">export async function loadUnreadTimeline(api: ReaderApi) {
  const { entries } = await api.getEntries({ status: 'unread', limit: 50 })
  return entries.filter((item) => item.title.trim().length > 0)
}</code></pre>
        <blockquote>良好的键盘流（<code>j</code> / <code>k</code> / <code>m</code> / <code>s</code>）配合温和的暖橙高亮，能让每日几百条订阅的巡检变成享受。</blockquote>
        <hr />
        <p id="fn-1">[1] 所有外源 HTML 都会自动剥离内联脚本与危险伪协议链接。</p>
      `,
    },
    {
      id: 1002,
      user_id: 1,
      feed_id: 102,
      status: 'unread',
      hash: 'demo-hash-1002',
      title: 'Miniflux Full-Text Search Tips: Quotes, OR, and Exclusions',
      url: 'https://miniflux.app/docs/search.html',
      comments_url: '',
      published_at: new Date(Date.now() - 2 * 3_600_000).toISOString(),
      created_at: new Date(Date.now() - 2 * 3_600_000).toISOString(),
      changed_at: new Date(Date.now() - 2 * 3_600_000).toISOString(),
      author: 'Miniflux Maintainers',
      share_code: '',
      starred: false,
      reading_time: 3,
      enclosures: null,
      tags: ['Miniflux', 'Search'],
      feed: byId.get(102),
      content: `
        <p>Miniflux converts search queries into PostgreSQL <code>websearch_to_tsquery</code> expressions.</p>
        <ul>
          <li>Use quotes for exact phrases: <code>"vue compiler"</code></li>
          <li>Use uppercase <code>OR</code> for alternatives: <code>rust OR typescript</code></li>
          <li>Prefix terms with <code>-</code> to exclude: <code>release -beta</code></li>
        </ul>
      `,
    },
    {
      id: 1003,
      user_id: 1,
      feed_id: 201,
      status: 'unread',
      hash: 'demo-hash-1003',
      title: '清晨光影与极简玻璃质感：城市建筑摄影辑',
      url: 'https://unsplash.com/photos/minimal-light',
      comments_url: '',
      published_at: new Date(Date.now() - 5 * 3_600_000).toISOString(),
      created_at: new Date(Date.now() - 5 * 3_600_000).toISOString(),
      changed_at: new Date(Date.now() - 5 * 3_600_000).toISOString(),
      author: 'Lin Studio',
      share_code: '',
      starred: false,
      reading_time: 2,
      enclosures: [
        {
          id: 5001,
          user_id: 1,
          entry_id: 1003,
          url: SAMPLE_SVG_COVER_2,
          mime_type: 'image/svg+xml',
          size: 4096,
          media_progression: 0,
        },
      ],
      tags: ['Photography'],
      feed: byId.get(201),
      content: `
        <p>切换到「图片画廊」视图时，包含封面或图片附件的文章会自动聚合为清爽的瀑布网格。</p>
        <figure>
          <img src="${SAMPLE_SVG_COVER_2}" alt="Morning Light Architecture" />
          <figcaption>点击任意文章配图均可打开支持缩放与键盘切换的灯箱。</figcaption>
        </figure>
      `,
    },
    {
      id: 1004,
      user_id: 1,
      feed_id: 301,
      status: 'read',
      hash: 'demo-hash-1004',
      title: 'EP.42 自托管 RSS 的长期主义：为什么我们依然需要个人阅读器',
      url: 'https://podcast.example.org/ep42',
      comments_url: '',
      published_at: new Date(Date.now() - 26 * 3_600_000).toISOString(),
      created_at: new Date(Date.now() - 26 * 3_600_000).toISOString(),
      changed_at: new Date(Date.now() - 26 * 3_600_000).toISOString(),
      author: '晚风电台',
      share_code: '',
      starred: true,
      reading_time: 5,
      enclosures: [
        {
          id: 5002,
          user_id: 1,
          entry_id: 1004,
          url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3',
          mime_type: 'audio/mpeg',
          size: 120_000,
          media_progression: 0,
        },
      ],
      tags: ['Podcast'],
      feed: byId.get(301),
      content: `
        <p>本期聊了聊如何用一台轻巧的 VPS 搭配 Miniflux + FluxLook 替代算法推荐流。</p>
        <p>正文底部直接挂载了音频附件播放器，一边听播客一边看 Show Notes 非常顺滑。</p>
      `,
    },
    {
      id: 1005,
      user_id: 1,
      feed_id: 101,
      status: 'unread',
      hash: 'demo-hash-1005',
      title: 'Pinia 3 最佳实践：保持单向数据流与优雅的乐观回滚',
      url: 'https://pinia.vuejs.org/',
      comments_url: '',
      published_at: new Date(Date.now() - 3 * 86_400_000).toISOString(),
      created_at: new Date(Date.now() - 3 * 86_400_000).toISOString(),
      changed_at: new Date(Date.now() - 3 * 86_400_000).toISOString(),
      author: 'Eduardo',
      share_code: '',
      starred: false,
      reading_time: 4,
      enclosures: null,
      tags: ['Pinia'],
      feed: byId.get(101),
      content: `
        <p>阅读器的交互响应必须零延迟：标已读和加星标先在本地立即反馈，如果后端报错再精准回滚状态与未读计数。</p>
      `,
    },
  ]
}
