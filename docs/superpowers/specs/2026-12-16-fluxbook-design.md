# FluxBook 设计文档

> 版本：2026-12-16  
> 定位：基于 Vue 3 的轻量自托管 Miniflux Web 阅读器前端（ReactFlux 功能骨架 × Folo 三栏阅读美学）

---

## 1. 项目意图与背景（Why）

用户已自行部署 **Miniflux**（v2.3.2+）作为 RSS 抓取与数据存储后端，希望构建一个**轻量、自托管、可作日常主力使用的现代化 Web 前端**（项目名：`fluxbook`）：

- **功能继承自 ReactFlux**：完整且贴合高频阅读习惯的 Miniflux REST API 交互能力（多种浏览视图、筛选与搜索语法、全文抓取、订阅源与分类管理、快捷键、自定义排版、配置备份等）。
- **视觉与交互参照 Folo**：安静克制的三栏桌面工作区布局（半透明订阅侧栏 + 过滤条目流 + 沉浸式正文画布）、Apple UIKit 风格的明暗自适应表面、暖橙强调色（`#FF5C00`）与细腻的浮层质感。
- **技术栈要求**：使用 **Vue 3 + TypeScript** 从零全新编写，追求清晰的模块化分层、严格类型安全与完备注释文档。

---

## 2. 目标、非目标与反目标（Goals / Non-Goals / Anti-Goals）

### 2.1 目标（Goals）
1. **Miniflux 全日常闭环**：支持 API Token 与账号密码（Basic Auth）连接用户自己的 Miniflux 实例；支持未读/星标/全部/历史视图、单条与批量标记已读、星标切换、服务端原文抓取（`fetch-content`）、全文搜索、第三方集成保存（`save`）、订阅源发现与增删改、分类管理、OPML 导入导出、错误源批量刷新与批量替换 Feed Host。
2. **Folo 风格三栏阅读体验**：
   - 可折叠、可拖拽调宽的半透明侧栏 + 条目流 + 正文阅读区；
   - 条目流支持「紧凑列表」「资讯卡片」「图片画廊」三种视图切换；
   - 阅读区支持字体族/字号/行高/栏宽/标题对齐调节、代码块语法高亮、脚注增强、预计阅读时间、音视频附件播放与图片灯箱缩放；
   - 全套高频快捷键（`j/k`、`m`、`s`、`v`、`f`、`r`、`/`、`[`、`?`）且可自定义。
3. **轻量自托管体验**：纯静态构建产物（SPA），无额外 Node/数据库后端依赖；提供 Vite 开发代理、Nginx 反代配置与多阶段 Dockerfile；同时内置可切换的 **本地 Demo Mock 数据源**，方便无后端连接时直观预览与自动化测试。
4. **严格的工程与文档洁癖**：
   - TypeScript `strict: true` + `vueCompilerOptions.strictTemplates: true`；
   - 统一的 `api / types / stores / composables / utils / components / views` 分层；
   - 所有对外类型、函数、Composable、Store 与 Vue SFC 均配有完整 JSDoc 注释（Vue SFC 采用双 `<script>` + `<script setup>` 模式挂载组件级 JSDoc）。

### 2.2 非目标（Non-Goals）
- 不自建独立后端服务或云端账号体系（一切真实订阅与文章数据仅存在于用户的 Miniflux 实例中）。
- 不实现 Folo 专有生态功能（如社交关注、打赏/钱包、Newsletter 收件箱、托管式 AI 摘要/播客转写后端）。
- 不做离线优先 IndexedDB 全量文章库与断网操作队列（已在架构选型中排除）。

### 2.3 反目标（Anti-Goals）
- **禁止**把 API 请求、状态更新与 DOM 渲染混写进庞大的单体 `.vue` 文件。
- **禁止**未经过 `DOMPurify` 清洗直接渲染 RSS 外源 HTML 正文（严防 XSS 与样式污染）。
- **禁止**使用花哨无意义的入场动画或低对比度配色干扰长文阅读专注感。

---

## 3. 约束与技术选型（Constraints）

| 维度 | 选定方案 | 说明 |
|---|---|---|
| 框架与构建 | Vue 3 (`^3.5`) + Vite (`^6`) + TypeScript (`^5.7`) | `<script setup lang="ts">` + 严格类型检查 |
| 路由与状态 | Vue Router (`^4`, Hash/History 可配，默认 WebHistory) + Pinia (`^3`) | 持久化状态使用轻量封装（不引入多余重型中间件） |
| 样式与图标 | Tailwind CSS v4 + CSS Design Tokens + `@iconify/vue` + `@iconify-json/mingcute` | 离线打包 MingCute 图标集，契合 Folo 视觉且自托管零外网图标请求 |
| 工具与安全 | `@vueuse/core`、`dompurify`、`highlight.js`（按常见语言按需注册） | 安全清洗 RSS HTML；代码高亮按需打包控制体积 |
| 测试与质量 | Vitest + `@vue/test-utils` + ESLint + `vue-tsc --noEmit` | 核心 API 客户端、去重/搜索/快捷键工具、关键组件具备单元测试 |
| 后端兼容性 | Miniflux REST API v1（面向 Miniflux >= 2.3.2） | 兼容标准 `/v1/*` 接口 |

> **工程默认决定（Builder Call）**：
> - **界面语言**：默认提供完整 **简体中文（`zh-CN`）** 与 **英文（`en-US`）** 双语词典（轻量 typed i18n composable，默认简体中文，支持设置页一键切换，无需引入重型运行时）。
> - **路由模式**：使用 `createWebHistory`，并在 `deploy/nginx.conf` 提供 `try_files $uri $uri/ /index.html;` 回退，兼顾 URL 整洁与自托管静态部署。
> - **长列表性能**：条目流优先采用分页增量加载（默认每页 50 条）配合稳定的 key 与轻量节流滚动监听；首版不强耦合复杂动态高度虚拟列表，避免卡片/图片视图高度抖动，后续可平滑替换。

---

## 4. 架构方案对比与决策（Approaches）

在讨论阶段评估了三种可行方案：

1. **方案 A：极简纯静态 SPA（已选定）**
   - 纯静态产物由 Nginx / Caddy 托管，通过 `MinifluxClient` 直连 Miniflux REST API（支持同域反代规避 CORS），Pinia 管理内存态与偏好持久化。
   - 优点：部署最轻、零服务端维护成本、架构边界最清晰；缺点：需 Miniflux 开启 CORS 或配置同域反向代理，离线不可浏览未缓存内容。
2. **方案 B：离线优先 PWA（SPA + IndexedDB + 同步队列）**
   - 优点：弱网/离线体验好；缺点：缓存淘汰、阅读状态双向冲突回滚逻辑重，偏离「轻量自托管日常 Web」目标。
3. **方案 C：Nuxt 3 / Nitro BFF 全栈代理**
   - 优点：免 CORS、可扩展服务端能力；缺点：需常驻 Node 进程，部署和维护明显变重。

---

## 5. 系统架构与核心模块设计

### 5.1 目录结构

```text
fluxbook/
├── deploy/
│   ├── Dockerfile                 # 多阶段构建：Node 打包 -> nginx:alpine
│   └── nginx.conf                 # SPA 静态托管 + /miniflux/ 反代示例
├── docs/
│   └── superpowers/specs/         # 设计与规划文档
├── src/
│   ├── api/
│   │   ├── client.ts              # HttpClient & MinifluxClient（鉴权、错误标准化、Abort）
│   │   ├── endpoints/             # auth.ts / entries.ts / feeds.ts / categories.ts / opml.ts / integrations.ts
│   │   ├── mock/                  # 本地演示数据源（实现统一 ReaderApi 接口）
│   │   └── index.ts               # API 工厂：根据认证模式切换 Real / Mock
│   ├── types/
│   │   ├── miniflux.ts            # Miniflux API 严格请求/响应类型
│   │   ├── reader.ts              # 视图模式、筛选条件、快捷键、排版偏好类型
│   │   └── index.ts
│   ├── stores/
│   │   ├── auth.ts                # 实例地址、Token/Basic 凭证、当前用户、Demo 模式状态
│   │   ├── subscriptions.ts       # 分类树、订阅源列表、未读计数、图标缓存、CRUD 与批量操作
│   │   ├── entries.ts             # 当前视图条目流、筛选/去重、分页、乐观更新与失败回滚
│   │   └── preferences.ts         # 主题、三栏宽度、视图模式、排版、阅读行为、快捷键、导入导出
│   ├── composables/
│   │   ├── useTheme.ts            # 明暗主题与系统跟随同步（data-theme / .dark）
│   │   ├── useKeyboardShortcuts.ts# 全局快捷键分发（自动避让输入框与弹窗冲突）
│   │   ├── useArticleProcessor.ts # DOMPurify 清洗、代码高亮、脚注、阅读时长、图片提取
│   │   ├── useAutoMarkRead.ts     # 滚动过半自动标记已读（IntersectionObserver）
│   │   ├── useResizablePanes.ts   # 三栏拖拽调宽与响应式断点切换
│   │   └── useI18n.ts             # 轻量类型安全中英双语切换
│   ├── utils/
│   │   ├── deduplicate.ts         # 按 hash / title / url 去重纯函数
│   │   ├── date.ts                # 相对时间与发布日期筛选区间计算
│   │   ├── rssUrl.ts              # 批量替换订阅源 Host 等 URL 工具
│   │   └── storage.ts             # localStorage / sessionStorage 安全读写封装
│   ├── components/
│   │   ├── common/                # Button / Modal / Popover / Dropdown / Toast / EmptyState / Kbd
│   │   ├── layout/                # ReaderShell（三栏骨架与移动端路由视图切换）
│   │   ├── sidebar/               # FeedSidebar / ScopeNav / CategoryTree / FeedItem
│   │   ├── stream/                # EntryStream / StreamHeader / EntryListItem / EntryCardItem / EntryGalleryItem / SearchBar
│   │   ├── reader/                # EntryReader / ReaderToolbar / ReaderCanvas / AttachmentPlayer / ImageLightbox / TypographyPopover
│   │   └── modals/                # SubscribeModal / FeedEditModal / CategoryModal / BatchManageModal / SettingsModal / ShortcutHelpModal
│   ├── views/
│   │   ├── LoginView.vue          # 连接 Miniflux 实例 / 进入 Demo 体验
│   │   └── ReaderView.vue         # 主阅读工作台（承载三栏与快捷键上下文）
│   ├── styles/
│   │   ├── tokens.css             # Apple UIKit × Folo 语义色板与玻璃拟态变量
│   │   ├── prose.css              # 正文排版（衬线/无衬线、引用、表格、代码、脚注）
│   │   └── main.css               # Tailwind v4 入口与全局基础样式
│   ├── router/
│   │   └── index.ts               # 路由守卫（未登录跳转 /login，支持工作区深链接参数）
│   ├── App.vue
│   └── main.ts
├── .env.example
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.app.json              # 含 strict: true & vueCompilerOptions.strictTemplates: true
├── vite.config.ts                 # 含可选开发期 /miniflux-proxy 代理
└── vitest.config.ts
```

### 5.2 Miniflux API 对接与认证设计

#### 连接方式
- **API Key（推荐）**：请求头携带 `X-Auth-Token: <token>`。
- **用户名 + 密码**：编码为 `Authorization: Basic <base64(user:pass)>`。
- **Demo 演示模式**：无需服务器，使用 `MockReaderApi` 返回预置多分类、多类型（技术文章、摄影画廊、播客音频、代码教程）样例数据，所有标已读/星标/订阅操作在内存态即时生效。
- **CORS 兼容**：用户可在登录页填写任意 Miniflux URL（直连）或相对路径如 `/miniflux`（配合开发期 Vite proxy 或生产 Nginx 反代）。

#### 核心端点映射（Miniflux v1）
| 功能域 | API 端点 |
|---|---|
| 鉴权与健康检查 | `GET /v1/me`、`GET /v1/version` |
| 计数与图标 | `GET /v1/feeds/counters`、`GET /v1/feeds/{id}/icon` |
| 分类管理 | `GET/POST /v1/categories`、`PUT/DELETE /v1/categories/{id}`、`PUT /v1/categories/{id}/mark-all-as-read` |
| 订阅源管理 | `GET/POST /v1/feeds`、`GET/PUT/DELETE /v1/feeds/{id}`、`PUT /v1/feeds/refresh`、`PUT /v1/feeds/{id}/refresh`、`PUT /v1/feeds/{id}/mark-all-as-read`、`POST /v1/discover` |
| OPML 导入导出 | `GET /v1/export`、`POST /v1/import` |
| 条目检索与筛选 | `GET /v1/entries`、`GET /v1/feeds/{id}/entries`、`GET /v1/categories/{id}/entries`（支持 `status`、`search`、`order`、`direction`、`published_after/before`、`limit`、`offset`） |
| 条目状态与操作 | `PUT /v1/entries`（批量设 `read`/`unread`）、`PUT /v1/entries/{id}/bookmark`、`GET /v1/entries/{id}/fetch-content`、`POST /v1/entries/{id}/save`、`PUT /v1/users/{id}/mark-all-as-read` |

#### 乐观更新原则
- 用户点击已读/未读/星标时，Store 立即更新本地条目及对应 Feed/全局未读计数，同时异步请求 Miniflux API；若请求失败则精准回滚状态并弹出错误 Toast，避免阻塞阅读节奏。

### 5.3 Folo 视觉系统与布局规范

#### 三栏空间骨架（桌面 `>= 1024px`）
```text
┌──────────────────┬─────────────────────────┬───────────────────────────────────────┐
│  Sidebar (256px) │   EntryStream (360px)   │          EntryReader (flex-1)         │
│  半透明苹果质感    │  筛选 + 搜索 + 视图切换    │      毛玻璃顶栏 + 居中净白/暗夜画布     │
├──────────────────┼─────────────────────────┼───────────────────────────────────────┤
│ [FluxBook]  + ⚙  │ 全部未读 · 42    [视图▾] │ [已读][星标][全文][保存][原文] [Aa]    │
│ ──────────────── │ [🔍 搜索支持 OR / -排除] │ ───────────────────────────────────── │
│ ● 全部文章    42 │ ┌─────────────────────┐ │                                       │
│ ● 仅看未读    42 │ │ 🟠 FeedIcon · 12m   │ │     文章标题（可选左对齐/居中）         │
│ ★ 星标收藏     7 │ │ 文章标题两行截断...  │ │     订阅源 · 作者 · 日期 · 约 4 分钟    │
│ ◷ 阅读历史       │ │ 摘要预览...   [图]  │ │                                       │
│ ──────────────── │ └─────────────────────┘ │     正文内容（56ch-80ch 舒适栏宽）      │
│ ▾ 技术博客    18 │ ┌─────────────────────┐ │     代码高亮 / 脚注增强 / 图片灯箱       │
│   Vue.js      10 │ │ 选中态高亮条（暖橙） │ │                                       │
│   Rust Weekly  8 │ └─────────────────────┘ │     音视频附件播放器（若存在）           │
└──────────────────┴─────────────────────────┴───────────────────────────────────────┘
```

#### 响应式断点
- **桌面端（`>= 1024px`）**：三栏并行展示，侧栏与列表栏边界支持拖拽调宽（`200–360px` 与 `280–520px`）并记住宽度；侧栏支持 `[` 键或按钮一键折叠。
- **平板端（`768px–1023px`）**：双栏（EntryStream + EntryReader），侧栏转为左侧抽屉呼出。
- **移动端（`< 768px`）**：单栏堆栈切换（侧栏导航 ↔ 条目流 ↔ 正文阅读），顶部保留清晰返回按钮与快捷操作。

#### 色彩与质感 Tokens（`tokens.css`）
- **Light 模式**：
  - Canvas（阅读画布）：`#FFFFFF`
  - Sidebar（半透明侧栏）：`rgba(245, 245, 247, 0.85)` + `backdrop-filter: blur(20px)`
  - Elevated / Card（浮层与卡片）：`#F7F7FA` / `rgba(255, 255, 255, 0.88)`
  - Hairline Border：`rgba(0, 0, 0, 0.08)`
  - Text Primary / Secondary / Tertiary：`#1D1D1F` / `#6E6E73` / `#AEAEB2`
- **Dark 模式**：
  - Canvas：`#111113`
  - Sidebar：`rgba(24, 24, 27, 0.86)` + `backdrop-filter: blur(20px)`
  - Elevated / Card：`#1B1B1F` / `rgba(28, 28, 32, 0.9)`
  - Hairline Border：`rgba(255, 255, 255, 0.09)`
  - Text Primary / Secondary / Tertiary：`#F4F4F5` / `#A1A1AA` / `#71717A`
- **品牌强调与状态色**：
  - Accent（Folo Warm Orange）：`#FF5C00`（Hover `#E55200`，选中浅底 `rgba(255, 92, 0, 0.11)`）
  - Starred：`#F59E0B`；Error Feed：`#EF4444`；Success：`#10B981`
- **玻璃拟态浮层**：弹窗、悬浮工具条、Toast 与 Popover 使用半透明背景 + `backdrop-filter: blur(20px) saturate(180%)` + 1px 柔和描边 + 轻阴影，克制不浮夸。

### 5.4 ReactFlux 核心能力覆盖清单

1. **三类条目流视图**：
   - **紧凑列表（List）**：高密度标题 + 来源图标 + 时间 + 未读橙点（可选显示小缩略图/单行摘要）。
   - **资讯卡片（Card）**：带封面大图/摘要预览的信息流卡片，适合博客与新闻浏览。
   - **图片画廊（Gallery）**：瀑布流/网格提取条目首图或图片附件，快速浏览摄影/设计订阅。
2. **阅读器增强**：
   - 正文排版浮窗：切换字体（System Sans / 优雅衬线 / 等宽）、字号（14–22px）、行高（1.5–2.0）、栏宽（56ch–80ch）、标题对齐（左/居中）。
   - 原文全文抓取：一键触发 `GET /v1/entries/{id}/fetch-content` 并缓存于当前条目展示（支持切换回原始 Feed 内容）。
   - 媒体与附件：内嵌图片点击打开支持缩放/键盘左右切换/ESC 关闭的 **ImageLightbox**；音频/视频 `enclosures` 渲染原生质感播放器。
   - 脚注与代码：自动识别常见 RSS 脚注锚点做平滑跳转/提示；代码块高亮并附一键复制按钮；顶部显示基于字数计算的预计阅读时间。
3. **搜索、筛选与去重**：
   - 搜索框直传 Miniflux `search` 参数（支持短语 `"..."`、`OR`、`-排除词`）；
   - 按状态（全部 / 未读 / 已读）、时间范围（今天 / 最近 7 天 / 30 天 / 全部）、排序方向（新到旧 / 旧到新）过滤；
   - 客户端去重开关：按 `无` / `Hash` / `标题` / `URL` 过滤重复推送文章。
   - 滚动自动标已读（可选开启）：`IntersectionObserver` 监听条目滚过视口顶部时自动批标已读。
4. **订阅源与系统管理**：
   - 订阅发现与添加（输入站点 URL 调用 `/v1/discover` 并选择候选 Feed 与分类）；
   - 订阅源编辑（重命名、移动分类、默认启用爬虫抓全文、屏蔽/保留正则规则、忽略 HTTP 缓存等 Miniflux 完整字段）；
   - 批量操作：一键刷新全部异常（`parsing_error_count > 0`）订阅源；按过滤条件批量替换订阅 URL 的 Host（例如一键迁移 RSSHub 实例域名）；
   - OPML 导入/导出、第三方集成快速保存（`POST /v1/entries/{id}/save`）、设置 JSON 导入/导出。
5. **键盘快捷键（默认映射且可在设置中修改）**：
   - `j` / `k`（或 `↓` / `↑`）：下一篇 / 上一篇条目
   - `m`：切换当前条目已读/未读
   - `s`：切换星标收藏
   - `f`：抓取当前文章全文
   - `v`：新标签页打开原文链接
   - `r`：刷新当前视图
   - `/`：聚焦搜索框
   - `[`：折叠/展开左侧订阅栏
   - `?`：打开快捷键速查面板

---

## 6. 留给实施阶段决定的细节（What's Left to the Builder）

以下实现细节可在制定实施计划与编码时直接拍板，无需再次确认：
- 组件内部微观 CSS 类名组织、Popover 定位逻辑（原生定位或 `@floating-ui/vue`）与动画缓动参数；
- 单元测试的具体 mock fixtures 构造与断言细节；
- `highlight.js` 首批注册语言清单（建议覆盖 `ts/js/vue/html/css/python/rust/go/bash/json/yaml/sql/markdown`）；
- `deploy/nginx.conf` 与 `Dockerfile` 的具体缓存头调优。
