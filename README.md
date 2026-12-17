<p align="center">
  <img src="./public/favicon.svg" alt="FluxLook Logo" width="84" height="84" />
</p>

<h1 align="center">FluxLook</h1>

<p align="center">
  基于 Vue 3 + TypeScript 的轻量自托管 Miniflux Web 阅读器前端
</p>

---

## 特性概览

- **完整的 Miniflux v1 交互闭环**
  - 支持 **API Token** 与 **Basic Auth** 登录自托管 Miniflux 实例，并内置免后端 **本地 Demo 模式** 方便体验与预览
  - 支持未读 / 全部 / 星标 / 历史视图、按分类或订阅源筛选，以及路由状态同步（`/unread`、`/all`、`/starred`、`/history`、`/category/:categoryId`、`/feed/:feedId`）
  - 支持单条与批量标记已读、星标切换、服务端全文抓取（`fetch-content`）、第三方集成保存、订阅源发现与增删改、分类管理、OPML 导入导出与批量管理
- **三栏桌面阅读体验**
  - 可折叠、可拖拽调宽的订阅侧栏 + 条目流 + 沉浸式正文画布
  - 条目流支持按日期分组、视图切换、滚动/悬停自动标记已读与去重选项
  - 正文阅读支持字体族 / 字号 / 行高 / 栏宽 / 标题对齐调节、`DOMPurify` 安全清洗、`highlight.js` 代码高亮、音视频附件播放与图片灯箱
- **主题与双语支持**
  - 支持浅色 / 深色 / 跟随系统主题与自定义强调色、全局界面字体设置
  - 内置 **简体中文（`zh-CN`）** 与 **英文（`en-US`）** 双语切换
  - 基于 `shadcn-vue`（`reka-ui`）+ Tailwind CSS v4 构建
- **高频快捷键（可在设置中自定义）**

| 快捷键 | 功能 |
|---|---|
| `j` / `↓` | 下一篇文章 |
| `k` / `↑` | 上一篇文章 |
| `m` | 切换已读 / 未读 |
| `s` | 切换星标 |
| `f` | 抓取服务端原文 |
| `v` | 打开原文链接 |
| `r` | 刷新当前列表 |
| `/` | 聚焦搜索框 |
| `[` | 折叠 / 展开侧边栏 |
| `?` | 打开快捷键帮助 |

---

## 技术栈

- **框架**：Vue 3 (`^3.5`) + Vite (`^6`) + TypeScript (`~5.7`)
- **路由与状态**：Vue Router (`^4`) + Pinia (`^3`) + `@vueuse/core`
- **UI 与样式**：Tailwind CSS v4 + `reka-ui` + `@iconify/vue`（`@iconify-json/mingcute`）+ `@lucide/vue`
- **内容安全与高亮**：`dompurify` + `highlight.js`
- **测试**：Vitest + `@vue/test-utils` + `happy-dom`

---

## 快速开始

### 环境要求

- Node.js >= 20（容器构建使用 `node:22-alpine`）
- pnpm

### 安装与本地开发

```bash
pnpm install
pnpm dev
```

默认开发服务器地址以 Vite 输出为准。若需要通过 Vite 开发代理规避自托管 Miniflux 的 CORS 限制，可参考 `.env.example` 创建 `.env.local`：

```dotenv
# 登录页默认预填的 Miniflux 地址（例如 https://rss.example.com 或 /miniflux）
VITE_DEFAULT_MINIFLUX_URL=

# 当 VITE_DEFAULT_MINIFLUX_URL=/miniflux 时，Vite 开发代理转发目标
VITE_MINIFLUX_PROXY_TARGET=http://localhost:8080

# 设为 "false" 可隐藏登录页的 Demo 模式入口
VITE_ENABLE_DEMO_MODE=true
```

### 常用脚本

```bash
pnpm dev        # 启动开发服务器
pnpm typecheck  # TypeScript + vue-tsc 类型检查
pnpm build      # 类型检查并构建生产静态产物（输出至 dist/）
pnpm preview    # 本地预览构建产物
pnpm test       # 运行 Vitest 单元测试
```

---

## 自托管部署

项目为纯静态 SPA，构建产物位于 `dist/`，可直接由任意静态文件服务器托管；仓库中同时提供了 Docker 与 Nginx 配置模板：

- [deploy/Dockerfile](deploy/Dockerfile)：基于 `node:22-alpine` 构建并使用 `nginx:alpine` 托管
- [deploy/nginx.conf](deploy/nginx.conf)：已配置 Vue Router History 模式回退（`try_files $uri $uri/ /index.html;`）与可选 `/miniflux/` 反向代理注释模板

使用 Docker 构建与运行示例：

```bash
docker build -f deploy/Dockerfile -t fluxlook .
docker run -d -p 8080:80 --name fluxlook fluxlook
```

---

## 开源协议

本项目基于 [MIT License](LICENSE) 开源。
