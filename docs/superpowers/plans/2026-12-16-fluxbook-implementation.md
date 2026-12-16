# FluxBook Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build FluxBook, a lightweight self-hosted Vue 3 + TypeScript Miniflux web reader combining ReactFlux's complete Miniflux reading/management features with Folo's 3-pane visual aesthetic.

**Architecture:** Pure static SPA organized into strict `api / types / stores / composables / utils / components / views` layers. A typed `ReaderApi` abstraction seamlessly backs both `MinifluxClient` (Miniflux REST API v1 with Token/Basic Auth) and `MockReaderApi` (built-in Demo mode), while Pinia stores coordinate optimistic read/bookmark state and user preferences.

**Tech Stack:** Vue 3 (`^3.5`), Vite (`^6`), TypeScript (`^5.7`), Pinia (`^3`), Vue Router (`^4`), Tailwind CSS v4, `@iconify/vue` + `@iconify-json/mingcute`, `@vueuse/core`, `dompurify`, `highlight.js`, Vitest + `@vue/test-utils`.

**Spec:** `docs/superpowers/specs/2026-12-16-fluxbook-design.md`

## Global Constraints

- Vue 3 (`^3.5`) + Vite (`^6`) + TypeScript (`^5.7`) with `strict: true` and `vueCompilerOptions.strictTemplates: true`.
- Vue Router (`^4`) using `createWebHistory` with Nginx fallback (`try_files $uri $uri/ /index.html;`).
- Styling with Tailwind CSS v4 + CSS design tokens (`src/styles/tokens.css`), offline-bundled icons via `@iconify/vue` + `@iconify-json/mingcute`.
- Security: All external RSS HTML MUST be sanitized via `dompurify` before rendering; external links MUST use `target="_blank" rel="noopener noreferrer"`.
- Documentation: Every exported type, function, composable, store, and Vue SFC MUST include JSDoc comments (Vue SFCs use dual `<script>` + `<script setup>` blocks for component-level JSDoc).
- Miniflux API compatibility: Miniflux `>= 2.3.2` REST `/v1/*` endpoints.
- Verification floor: `vue-tsc --noEmit` and Vitest unit/component tests pass cleanly on every task.

## Review Focus

- **Untrusted RSS HTML payloads:** `<script>`, `onerror=` attributes, `javascript:` URLs, and `<style>` tags in feed entries must be stripped cleanly without breaking legitimate code blocks or images (pinned in Task 5 `useArticleProcessor.spec.ts`).
- **User-entered server URL normalization:** Trailing slashes, extra `/v1` suffix, or relative proxy paths like `/miniflux` must normalize cleanly to `<base>/v1/...` without double slashes (pinned in Task 3 `client.spec.ts`).
- **Optimistic update rollback & counter floor:** Failed `markAsRead` / `toggleBookmark` API calls must roll back both entry status and feed/global unread counts accurately, and counters must never drop below `0` (pinned in Task 4 `entries.spec.ts`).
- **Shortcut isolation in inputs & modals:** Pressing `j/k/m/s/f/v/r///[/?` while focused in `<input>`, `<textarea>`, `[contenteditable]`, or an open modal must not trigger reader actions (pinned in Task 5 `useKeyboardShortcuts.spec.ts`).
- **Deduplication edge cases:** Client-side deduplication by `hash`, `title`, or `url` must preserve original entry order and safely ignore entries with empty/missing deduplication keys (pinned in Task 2 `deduplicate.spec.ts`).

---

### Task 1: Project Scaffolding, Strict TypeScript, Design Tokens & Self-Hosting Config

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.app.json`
- Create: `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `vitest.config.ts`
- Create: `.env.example`
- Create: `.gitignore`
- Create: `index.html`
- Create: `src/styles/tokens.css`
- Create: `src/styles/prose.css`
- Create: `src/styles/main.css`
- Create: `src/env.d.ts`
- Create: `deploy/nginx.conf`
- Create: `deploy/Dockerfile`
- Test: `tests/smoke.spec.ts`

**Interfaces:**
- Consumes: None (initial project root).
- Produces: `pnpm typecheck` (`vue-tsc --noEmit`), `pnpm test` (`vitest run`), `pnpm build` (`vite build`), CSS custom property tokens (`--bg-canvas`, `--bg-sidebar`, `--bg-elevated`, `--border-hairline`, `--text-primary`, `--text-secondary`, `--text-tertiary`, `--accent: #FF5C00`, `--accent-soft`, `--color-starred`, `--color-danger`, `--color-success`), and `deploy/` artifacts.

- [ ] **Step 1: Initialize git repo and write `package.json` + `.gitignore` + `.env.example`**

Configure dependencies: `vue`, `vue-router`, `pinia`, `@vueuse/core`, `@iconify/vue`, `@iconify-json/mingcute`, `dompurify`, `highlight.js`; devDependencies: `vite`, `@vitejs/plugin-vue`, `@tailwindcss/vite`, `tailwindcss`, `typescript`, `vue-tsc`, `@types/dompurify`, `vitest`, `@vue/test-utils`, `happy-dom`. Add scripts `dev`, `build`, `preview`, `typecheck`, `test`.

- [ ] **Step 2: Install dependencies and verify lockfile**

Run: `pnpm install`
Expected: `node_modules` and `pnpm-lock.yaml` created with exit code 0.

- [ ] **Step 3: Configure strict TypeScript (`tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`) and Vite/Vitest**

Set `"strict": true`, `"noUncheckedIndexedAccess": true`, `"verbatimModuleSyntax": true`, `"paths": { "@/*": ["./src/*"] }`, and `"vueCompilerOptions": { "strictTemplates": true }` in `tsconfig.app.json`. Configure `@` alias and optional `/miniflux-proxy` dev proxy in `vite.config.ts`, and `happy-dom` environment in `vitest.config.ts`.

- [ ] **Step 4: Create Folo-inspired CSS tokens (`src/styles/tokens.css`), prose styles (`src/styles/prose.css`), `src/styles/main.css`, `index.html`, and `deploy/*`**

Define light (`:root`) and dark (`[data-theme="dark"]` / `.dark`) semantic tokens matching the spec (`#FFFFFF` / `#111113` canvas, translucent sidebar with `blur(20px)`, `#FF5C00` accent), glassmorphic utility class `.glass-panel`, and `deploy/nginx.conf` + `deploy/Dockerfile`.

- [ ] **Step 5: Write smoke test in `tests/smoke.spec.ts` verifying environment & run checks**

```ts
import { describe, expect, it } from 'vitest'

describe('workspace toolchain', () => {
  it('runs vitest with happy-dom', () => {
    expect(typeof document).toBe('object')
  })
})
```

Run: `pnpm typecheck && pnpm test`
Expected: PASS (0 TS errors, 1 passing test).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vue 3 strict workspace, Folo tokens, and deploy config"
```

---

### Task 2: Domain Types, Pure Utilities & Typed i18n

**Files:**
- Create: `src/types/miniflux.ts`
- Create: `src/types/reader.ts`
- Create: `src/types/index.ts`
- Create: `src/utils/storage.ts`
- Create: `src/utils/deduplicate.ts`
- Create: `src/utils/date.ts`
- Create: `src/utils/rssUrl.ts`
- Create: `src/composables/useI18n.ts`
- Test: `tests/utils/deduplicate.spec.ts`
- Test: `tests/utils/rssUrl.spec.ts`
- Test: `tests/utils/date.spec.ts`
- Test: `tests/composables/useI18n.spec.ts`

**Interfaces:**
- Consumes: Task 1 TypeScript config.
- Produces:
  - Types in `src/types/index.ts`: `MinifluxUser`, `MinifluxCategory`, `MinifluxFeed`, `MinifluxFeedIcon`, `MinifluxEnclosure`, `MinifluxEntry`, `EntriesResponse`, `FeedCounters`, `FeedDiscoverResult`, `EntryStatus` (`'read' | 'unread' | 'removed'`), `EntryOrder` (`'id' | 'status' | 'published_at' | 'category_title' | 'category_id'`), `SortDirection` (`'asc' | 'desc'`), `EntryQueryParams`, `CreateFeedPayload`, `UpdateFeedPayload`, `AuthCredentials`, `ScopeTarget`, `ViewMode` (`'list' | 'card' | 'gallery'`), `DeduplicateMode` (`'none' | 'hash' | 'title' | 'url'`), `DateRangeFilter` (`'all' | 'today' | '7d' | '30d'`), `ReaderPreferences`, `ShortcutAction`, `ShortcutMap`.
  - `deduplicateEntries(entries: MinifluxEntry[], mode: DeduplicateMode): MinifluxEntry[]` in `src/utils/deduplicate.ts`
  - `replaceFeedHost(feedUrl: string, newHost: string): string` and `filterFeedsByPattern(feeds: MinifluxFeed[], query: string): MinifluxFeed[]` in `src/utils/rssUrl.ts`
  - `getPublishedAfterTimestamp(range: DateRangeFilter, now?: Date): number | undefined` and `formatRelativeTime(isoDate: string, locale: 'zh-CN' | 'en-US', now?: Date): string` in `src/utils/date.ts`
  - `readStorage<T>(storage: Storage, key: string, fallback: T): T` and `writeStorage<T>(storage: Storage, key: string, value: T): void` in `src/utils/storage.ts`
  - `useI18n(): { locale: Ref<'zh-CN' | 'en-US'>; setLocale: (next: 'zh-CN' | 'en-US') => void; t: (key: I18nKey, params?: Record<string, string | number>) => string }` in `src/composables/useI18n.ts`

- [ ] **Step 1: Write failing tests for `deduplicateEntries`, `replaceFeedHost`, `date`, and `useI18n`**

In `tests/utils/deduplicate.spec.ts`, assert: `'none'` returns all; `'hash'`/`'title'`/`'url'` keep first occurrence and preserve order; entries with empty/whitespace keys are not dropped as duplicates of each other (Review Focus #5).
In `tests/utils/rssUrl.spec.ts`, assert host replacement preserves path & query (`https://rsshub.app/github/trending` + `rsshub.myhost.com` -> `https://rsshub.myhost.com/github/trending`), handles scheme-less input, and returns invalid URLs unchanged.
In `tests/utils/date.spec.ts`, assert `'today' | '7d' | '30d' | 'all'` Unix timestamp calculation and relative time formatting in `zh-CN` & `en-US`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test tests/utils tests/composables/useI18n.spec.ts`
Expected: FAIL with module-not-found errors.

- [ ] **Step 3: Implement `src/types/*`, `src/utils/*`, and `src/composables/useI18n.ts` with complete JSDoc**

Ensure strict types match Miniflux v2.3.2+ JSON fields (`parsing_error_count`, `parsing_error_message`, `crawler`, `blocklist_rules`, `keeplist_rules`, `scraper_rules`, `ignore_http_cache`, `enclosures`, `reading_time`, etc.).

- [ ] **Step 4: Run typecheck and tests to verify pass**

Run: `pnpm typecheck && pnpm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/types src/utils src/composables/useI18n.ts tests/
git commit -m "feat: add Miniflux domain types, pure utilities, and typed i18n"
```

---

### Task 3: Miniflux REST Client, Endpoints & Demo Mock API

**Files:**
- Create: `src/api/types.ts`
- Create: `src/api/client.ts`
- Create: `src/api/endpoints/auth.ts`
- Create: `src/api/endpoints/categories.ts`
- Create: `src/api/endpoints/feeds.ts`
- Create: `src/api/endpoints/entries.ts`
- Create: `src/api/endpoints/opml.ts`
- Create: `src/api/endpoints/integrations.ts`
- Create: `src/api/mock/fixtures.ts`
- Create: `src/api/mock/mockClient.ts`
- Create: `src/api/index.ts`
- Test: `tests/api/client.spec.ts`
- Test: `tests/api/mockClient.spec.ts`

**Interfaces:**
- Consumes: Task 2 types (`src/types/index.ts`).
- Produces:
  - `ApiError` class (`status: number`, `message: string`, `isUnauthorized: boolean`) in `src/api/client.ts`
  - `normalizeBaseUrl(rawUrl: string): string` in `src/api/client.ts`
  - `ReaderApi` interface in `src/api/types.ts` covering all endpoints: `getMe`, `getVersion`, `getCounters`, `getCategories`, `createCategory`, `updateCategory`, `deleteCategory`, `markCategoryAsRead`, `getFeeds`, `getFeed`, `getFeedIcon`, `createFeed`, `updateFeed`, `deleteFeed`, `refreshFeed`, `refreshAllFeeds`, `markFeedAsRead`, `discoverFeeds`, `exportOpml`, `importOpml`, `getEntries`, `getFeedEntries`, `getCategoryEntries`, `getEntry`, `updateEntriesStatus`, `toggleBookmark`, `fetchEntryContent`, `saveEntry`, `markUserAllAsRead`.
  - `createReaderApi(credentials: AuthCredentials): ReaderApi` in `src/api/index.ts`

- [ ] **Step 1: Write failing tests in `tests/api/client.spec.ts` and `tests/api/mockClient.spec.ts`**

Test cases:
1. `normalizeBaseUrl`: trims trailing slashes, strips accidental `/v1` suffix, handles relative paths like `/miniflux/` -> `/miniflux` (Review Focus #2).
2. `MinifluxClient` injects `X-Auth-Token` for `token` mode and `Authorization: Basic ...` for `basic` mode.
3. Non-2xx JSON `{ error_message }` throws `ApiError` with status and `isUnauthorized === true` on `401`.
4. `MockReaderApi`: returns seeded categories/feeds/entries, persists in-memory `updateEntriesStatus`, `toggleBookmark`, `fetchEntryContent`, `createFeed`, `deleteFeed`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test tests/api`
Expected: FAIL.

- [ ] **Step 3: Implement `ReaderApi`, `MinifluxClient`, all endpoint modules, `MockReaderApi` fixtures, and `createReaderApi`**

Add thorough JSDoc on `ReaderApi`, `MinifluxClient`, and each endpoint function. Keep `MockReaderApi` fixtures rich enough to showcase List, Card, Gallery (image enclosures), Audio/Video podcast enclosures, and fenced code blocks.

- [ ] **Step 4: Run typecheck and tests to verify pass**

Run: `pnpm typecheck && pnpm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/api tests/api
git commit -m "feat: implement Miniflux REST client, endpoints, and demo mock API"
```

---

### Task 4: Pinia Stores (`auth`, `preferences`, `subscriptions`, `entries`)

**Files:**
- Create: `src/stores/auth.ts`
- Create: `src/stores/preferences.ts`
- Create: `src/stores/subscriptions.ts`
- Create: `src/stores/entries.ts`
- Test: `tests/stores/auth.spec.ts`
- Test: `tests/stores/preferences.spec.ts`
- Test: `tests/stores/entries.spec.ts`

**Interfaces:**
- Consumes: Task 2 types/utils, Task 3 `createReaderApi` & `ReaderApi`.
- Produces:
  - `useAuthStore`: `credentials`, `user`, `serverVersion`, `isAuthenticated`, `isDemoMode`, `api` (computed `ReaderApi | null`), `login(creds, remember)`, `enterDemoMode()`, `restoreSession()`, `logout()`.
  - `usePreferencesStore`: `theme`, `viewModeByScope`, `sidebarCollapsed`, `sidebarWidth`, `streamWidth`, `typography` (`fontFamily`, `fontSize`, `lineHeight`, `maxWidth`, `titleAlign`), `reading` (`autoMarkReadOnScroll`, `deduplicateMode`, `openOriginalInNewTab`, `defaultFetchFullText`), `shortcuts`, `exportSettingsJson()`, `importSettingsJson(raw)`, `resetShortcuts()`.
  - `useSubscriptionsStore`: `categories`, `feeds`, `counters`, `icons`, `totalUnread`, `erroredFeeds`, `fetchAll()`, `fetchFeedIcon(feedId)`, `refreshAll()`, `refreshErroredFeeds()`, `batchReplaceHost(feedIds, newHost)`, `createCategory(...)`, `updateCategory(...)`, `deleteCategory(...)`, `createFeed(...)`, `updateFeed(...)`, `deleteFeed(...)`, `markScopeAsRead(scope)`.
  - `useEntriesStore`: `items` (filtered/deduplicated computed), `rawItems`, `total`, `hasMore`, `activeScope`, `activeEntryId`, `activeEntry`, `filters` (`status`, `search`, `direction`, `dateRange`), `isLoading`, `isFetchingFullText`, `setScope(scope)`, `setSearch(query)`, `setFilters(partial)`, `loadEntries(reset?)`, `selectEntry(id)`, `toggleReadStatus(id)`, `markIdsAsRead(ids)`, `toggleBookmark(id)`, `fetchFullContent(id)`, `saveToIntegration(id)`.

- [ ] **Step 1: Write failing tests for stores**

Test cases:
- `auth.spec.ts`: `login` validates via `getMe()`, stores credentials in `localStorage` when `remember=true` or `sessionStorage` when `remember=false`; `enterDemoMode()` sets demo user; `logout()` clears both storages.
- `preferences.spec.ts`: `exportSettingsJson()` / `importSettingsJson()` round-trips typography, reading, and shortcut overrides, and rejects malformed JSON cleanly.
- `entries.spec.ts`: optimistic `toggleReadStatus` updates entry status + feed unread counter immediately; when API rejects, reverts both entry status and unread counter without letting counters go below `0` (Review Focus #3); `loadEntries` merges pagination offsets without duplicate entry IDs.

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test tests/stores`
Expected: FAIL.

- [ ] **Step 3: Implement all four Pinia stores with JSDoc and clean error handling**

- [ ] **Step 4: Run typecheck and tests to verify pass**

Run: `pnpm typecheck && pnpm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/stores tests/stores
git commit -m "feat: add auth, preferences, subscriptions, and entries Pinia stores"
```

---

### Task 5: Core Composables (`useTheme`, `useArticleProcessor`, `useKeyboardShortcuts`, `useAutoMarkRead`, `useResizablePanes`)

**Files:**
- Create: `src/composables/useTheme.ts`
- Create: `src/composables/useArticleProcessor.ts`
- Create: `src/composables/useKeyboardShortcuts.ts`
- Create: `src/composables/useAutoMarkRead.ts`
- Create: `src/composables/useResizablePanes.ts`
- Create: `src/composables/useToast.ts`
- Test: `tests/composables/useArticleProcessor.spec.ts`
- Test: `tests/composables/useKeyboardShortcuts.spec.ts`
- Test: `tests/composables/useAutoMarkRead.spec.ts`

**Interfaces:**
- Consumes: Task 4 `usePreferencesStore`, `dompurify`, `highlight.js`, `@vueuse/core`.
- Produces:
  - `useTheme()`: syncs `preferences.theme` (`'light' | 'dark' | 'system'`) with `document.documentElement.dataset.theme` and `.dark` class.
  - `processArticleHtml(html: string, baseUrl?: string): ProcessedArticle` in `src/composables/useArticleProcessor.ts` returning `{ sanitizedHtml: string; readingTimeMinutes: number; images: ArticleImage[]; hasFootnotes: boolean }`.
  - `useKeyboardShortcuts(handlers: Partial<Record<ShortcutAction, () => void>>, isBlocked: Ref<boolean>)`
  - `useAutoMarkRead(containerRef: Ref<HTMLElement | null>, enabled: Ref<boolean>, onMarkIds: (ids: number[]) => void)`
  - `useResizablePanes(options)` handling mouse drag resizing within min/max bounds and responsive viewport mode (`'desktop' | 'tablet' | 'mobile'`).
  - `useToast()`: reactive toast queue (`showToast(message, type)`).

- [ ] **Step 1: Write failing tests for `useArticleProcessor`, `useKeyboardShortcuts`, and `useAutoMarkRead`**

Test cases:
- `useArticleProcessor.spec.ts`: strips `<script>`, `onerror=`, `javascript:` links, `<style>`; adds `target="_blank" rel="noopener noreferrer"` to external links; highlights `<pre><code>` blocks; extracts image list (`src`, `alt`); computes `readingTimeMinutes >= 1` (Review Focus #1).
- `useKeyboardShortcuts.spec.ts`: triggers mapped action on `window` keydown; ignores events when `event.target` is `INPUT`/`TEXTAREA`/`SELECT`/`contenteditable` or when `isBlocked` is `true` or modifier keys (`Ctrl`/`Meta`/`Alt`) are held (Review Focus #4).
- `useAutoMarkRead.spec.ts`: triggers `onMarkIds` when unread item exits above root top when `enabled=true`, and does nothing when `enabled=false`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test tests/composables`
Expected: FAIL.

- [ ] **Step 3: Implement composables with JSDoc & selective `highlight.js` language registration**

Register common languages (`typescript`, `javascript`, `xml`, `css`, `python`, `rust`, `go`, `bash`, `json`, `yaml`, `sql`, `markdown`) so bundle size stays lean.

- [ ] **Step 4: Run typecheck and tests to verify pass**

Run: `pnpm typecheck && pnpm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/composables tests/composables
git commit -m "feat: add article sanitizer, shortcuts, theme, auto-mark-read, and layout composables"
```

---

### Task 6: Common UI Primitives, Router & LoginView

**Files:**
- Create: `src/components/common/AppButton.vue`
- Create: `src/components/common/AppModal.vue`
- Create: `src/components/common/AppPopover.vue`
- Create: `src/components/common/AppToastContainer.vue`
- Create: `src/components/common/EmptyState.vue`
- Create: `src/components/common/KbdBadge.vue`
- Create: `src/views/LoginView.vue`
- Create: `src/router/index.ts`
- Create: `src/App.vue`
- Create: `src/main.ts`
- Test: `tests/views/LoginView.spec.ts`

**Interfaces:**
- Consumes: Task 4 `useAuthStore`, Task 5 `useTheme` & `useToast`, Task 2 `useI18n`.
- Produces: Reusable glassmorphic common components (each with dual `<script>` + `<script setup>` JSDoc), `/login` & `/` routes with auth navigation guard, and `LoginView.vue`.

- [ ] **Step 1: Write failing test in `tests/views/LoginView.spec.ts`**

Test cases: renders Token / Basic Auth mode tabs; submitting Token form calls `authStore.login` with `{ mode: 'token', serverUrl, token }` and navigates to `/`; clicking "体验本地演示模式" calls `authStore.enterDemoMode()` and navigates to `/`; displays inline error message when `login` rejects.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/views/LoginView.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Implement common UI components, `LoginView.vue`, `src/router/index.ts`, `src/App.vue`, `src/main.ts`**

Follow Folo's restrained Apple-like visual polish: clean translucent card on subtle canvas, MingCute icons, accessible focus rings, zero gratuitous animations.

- [ ] **Step 4: Run typecheck and tests to verify pass**

Run: `pnpm typecheck && pnpm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/common src/views/LoginView.vue src/router src/App.vue src/main.ts tests/views/LoginView.spec.ts
git commit -m "feat: add common glassmorphic UI components, router, and LoginView"
```

---

### Task 7: Main 3-Pane Shell & Left `FeedSidebar`

**Files:**
- Create: `src/components/layout/ReaderShell.vue`
- Create: `src/components/sidebar/FeedSidebar.vue`
- Create: `src/components/sidebar/ScopeNav.vue`
- Create: `src/components/sidebar/CategoryTree.vue`
- Create: `src/components/sidebar/FeedItem.vue`
- Create: `src/views/ReaderView.vue` (initial shell integration)
- Test: `tests/components/FeedSidebar.spec.ts`

**Interfaces:**
- Consumes: Task 4 `subscriptions` & `entries` & `preferences` stores, Task 5 `useResizablePanes`.
- Produces: `ReaderShell.vue` (slots `sidebar`, `stream`, `reader` + responsive tablet drawer & mobile stack navigation) and `FeedSidebar.vue` emitting `open-subscribe`, `open-settings`, `open-category-modal`, `edit-feed`, `manage-feeds`.

- [ ] **Step 1: Write failing test in `tests/components/FeedSidebar.spec.ts`**

Test cases: renders built-in scopes (`all`, `unread`, `starred`, `history`) with total unread count; clicking a scope calls `entriesStore.setScope`; collapsing/expanding a category toggles visible feeds; feeds with `parsing_error_count > 0` render error indicator badge.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/components/FeedSidebar.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `ReaderShell.vue`, `FeedSidebar.vue` subcomponents, and wire into `ReaderView.vue`**

- [ ] **Step 4: Run typecheck and tests to verify pass**

Run: `pnpm typecheck && pnpm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/layout src/components/sidebar src/views/ReaderView.vue tests/components/FeedSidebar.spec.ts
git commit -m "feat: build Folo-style 3-pane ReaderShell and translucent FeedSidebar"
```

---

### Task 8: Middle Pane `EntryStream` (List / Card / Gallery Views + Search & Filters)

**Files:**
- Create: `src/components/stream/EntryStream.vue`
- Create: `src/components/stream/StreamHeader.vue`
- Create: `src/components/stream/SearchBar.vue`
- Create: `src/components/stream/EntryListItem.vue`
- Create: `src/components/stream/EntryCardItem.vue`
- Create: `src/components/stream/EntryGalleryItem.vue`
- Test: `tests/components/EntryStream.spec.ts`

**Interfaces:**
- Consumes: Task 4 `entries`, `subscriptions`, `preferences` stores; Task 5 `useAutoMarkRead`.
- Produces: `EntryStream.vue` supporting `'list' | 'card' | 'gallery'` view switching persisted per scope, debounced Miniflux search (`search` query param with `"phrase" OR -exclude` hint tooltip), status/date/direction filter popover, batch "全部标为已读" with confirmation, keyboard-active item auto-scroll into view, and "加载更多" pagination.

- [ ] **Step 1: Write failing test in `tests/components/EntryStream.spec.ts`**

Test cases: switches between `list`, `card`, and `gallery` item renderers via view selector; submitting search dispatches `entriesStore.setSearch`; clicking an entry invokes `entriesStore.selectEntry(id)`; clicking mark-all-as-read prompts confirmation before calling `subscriptionsStore.markScopeAsRead`.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/components/EntryStream.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `EntryStream.vue` and view item components, and mount in `ReaderView.vue`**

- [ ] **Step 4: Run typecheck and tests to verify pass**

Run: `pnpm typecheck && pnpm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/stream src/views/ReaderView.vue tests/components/EntryStream.spec.ts
git commit -m "feat: add EntryStream with list/card/gallery views, search, and filters"
```

---

### Task 9: Right Pane `EntryReader`, Media Player, Typography Popover & `ImageLightbox`

**Files:**
- Create: `src/components/reader/EntryReader.vue`
- Create: `src/components/reader/ReaderToolbar.vue`
- Create: `src/components/reader/ReaderCanvas.vue`
- Create: `src/components/reader/TypographyPopover.vue`
- Create: `src/components/reader/AttachmentPlayer.vue`
- Create: `src/components/reader/ImageLightbox.vue`
- Test: `tests/components/EntryReader.spec.ts`

**Interfaces:**
- Consumes: Task 4 `entries` & `preferences` stores, Task 5 `processArticleHtml`.
- Produces: `EntryReader.vue` with sticky frosted action bar (read/unread, star, fetch full text, save integration, open original, typography `Aa` popover, prev/next), centered readable canvas (`56ch–80ch`, font family/size/line height/alignment), code copy buttons, footnote jump support, `<audio>`/`<video>` enclosure player, and click-to-zoom/keyboard-navigable `ImageLightbox`.

- [ ] **Step 1: Write failing test in `tests/components/EntryReader.spec.ts`**

Test cases: renders empty state when no entry selected; renders sanitized article HTML & estimated reading time; clicking fetch-content calls `entriesStore.fetchFullContent(entry.id)`; clicking an article image opens `ImageLightbox` and `Escape` closes it; audio enclosure renders `<audio controls>`.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/components/EntryReader.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `EntryReader.vue` subcomponents and wire into `ReaderView.vue`**

- [ ] **Step 4: Run typecheck and tests to verify pass**

Run: `pnpm typecheck && pnpm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/reader src/views/ReaderView.vue tests/components/EntryReader.spec.ts
git commit -m "feat: add EntryReader canvas, typography popover, enclosures, and ImageLightbox"
```

---

### Task 10: Management Modals, Keyboard Shortcuts Wiring & Final Verification

**Files:**
- Create: `src/components/modals/SubscribeModal.vue`
- Create: `src/components/modals/FeedEditModal.vue`
- Create: `src/components/modals/CategoryModal.vue`
- Create: `src/components/modals/BatchManageModal.vue`
- Create: `src/components/modals/SettingsModal.vue`
- Create: `src/components/modals/ShortcutHelpModal.vue`
- Modify: `src/views/ReaderView.vue`
- Test: `tests/components/Modals.spec.ts`

**Interfaces:**
- Consumes: Task 4 stores, Task 5 `useKeyboardShortcuts`, Task 6 `AppModal`.
- Produces: Complete modal suite wired into `ReaderView.vue` together with global keyboard shortcuts (`j/k/m/s/f/v/r///[/?`):
  - `SubscribeModal`: feed discovery (`discoverFeeds`), direct URL subscribe, category picker, OPML file import/export.
  - `FeedEditModal`: full Miniflux feed options (`title`, `category_id`, `crawler`, `blocklist_rules`, `keeplist_rules`, `scraper_rules`, `ignore_http_cache`, delete feed).
  - `CategoryModal`: create / rename / delete category.
  - `BatchManageModal`: list errored feeds + one-click batch refresh; filter feeds by URL substring + preview & apply batch host replacement (e.g. RSSHub instance migration).
  - `SettingsModal`: tabs for 外观与排版 / 阅读行为 / 快捷键自定义（冲突检测）/ 账户与数据备份（导出导入 JSON、切换语言、退出登录）。
  - `ShortcutHelpModal`: keyboard shortcut cheat sheet.

- [ ] **Step 1: Write failing tests in `tests/components/Modals.spec.ts`**

Test cases:
- `SubscribeModal`: discovers feeds from URL and submits `subscriptionsStore.createFeed`.
- `BatchManageModal`: filters feeds and previews replaced host URLs before invoking `subscriptionsStore.batchReplaceHost`.
- `SettingsModal`: detects duplicate keybinding conflict when reassigning a shortcut; exports JSON settings.

- [ ] **Step 2: Run test to verify they fail**

Run: `pnpm test tests/components/Modals.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Implement all six modals and wire modal states + `useKeyboardShortcuts` in `ReaderView.vue`**

- [ ] **Step 4: Run full project verification suite**

Run: `pnpm typecheck && pnpm test && pnpm build`
Expected: PASS (`vue-tsc --noEmit` exits 0, all Vitest suites pass, Vite production bundle builds cleanly in `dist/`).

- [ ] **Step 5: Commit**

```bash
git add src/components/modals src/views/ReaderView.vue tests/components/Modals.spec.ts
git commit -m "feat: add subscription, batch management, settings modals, and keyboard shortcuts"
```
