# ApexTracker V1.0.0 精简实施计划

> 依据：`ApexTracker_V1.0.0_PRD.md` ＋ 2026-08-07 已确认决策
> 已确认决策：全新重写；服务端 PNG 改为前端 canvas 生成；接受"有后端、需要常驻服务器"的部署方式；地图/英雄资源采用种子数据导入，不做后台逐条维护。

---

## 0. 决策与架构压缩摘要

| 维度 | 原 PRD | 精简方案 | 理由 |
| --- | --- | --- | --- |
| 产品形态 | 全新系统 | 全新重写，单体 Nuxt 3 应用 | 单一代码库，前后端一起部署 |
| 数据库 | PostgreSQL | SQLite（node:sqlite 内置，Node ≥22.13） | 单文件、零运维、无原生编译、备份即拷贝 |
| 缓存 / 队列 | Redis / BullMQ | 进程内 TTL Map ＋ setInterval 调度 | 少量玩家无需分布式队列 |
| 轮询调度 | BullMQ Worker | 同一 Node 进程内 setInterval，按玩家错峰 | 减少一个常驻进程与运维面 |
| PNG 生成 | 服务端 | 前端 canvas 按模板绘制 | 避开无头浏览器与 CJK 字体服务器端负担 |
| 地图/英雄资源 | 后台逐条上传维护 | 版本化 JSON 种子数据，首次启动从 Apex Legends Wiki(Gamepedia) 自动解析并下载图片导入 | 27 英雄＋十几张地图一次性入库，后台页降级为只读列表 |
| 前端框架 | Nuxt 页面（PRD 数据流原文） | Nuxt 3（Vue 3） | 与 PRD 一致；路由、SSR、API 同构 |
| 数据源 | Apex Legends Status API | 沿用 Mozambique API（`api.mozambiquehe.re`），复用现有 `index.html` 已验证的解析逻辑 | 已实测 CORS 与端点可用性 |
| 伤害数据 | 恒为 `null` | 快照累计伤害，可用则估算，不可用则 `null` 显示"暂无数据" | 现有应用已能算出 dpm，说明响应含累计伤害；与击杀同口径 |

架构链路：

```
Apex Legends Status API
        │  (服务端 Authorization Header)
        ▼
provider-adapter（模块，隔离第三方）
        │
        ├──► /maprotation  → 地图缓存（进程内 TTL）→ Public API → 前端地图页
        │
        └──► setInterval 轮询 ─► PlayerSnapshot 入库 ─► 差异计算 ─► EstimatedStatChange 入库
                                                                        │
                                                                        ▼
                            前端页面 ◄── Public API ◄── SQLite ◄── 卡片/战绩查询
```

---

## 1. 技术选型

| 层 | 选型 | 说明 |
| --- | --- | --- |
| 前端 | Nuxt 3（Vue 3） | 覆盖全部前台 7 页＋后台 5 页；Nitro 提供 API 层 |
| 后端 | Nuxt Nitro（同进程） | `/api/public/*`、`/api/admin/*` |
| 数据库 | SQLite（node:sqlite，Node ≥22.13） | 文件位于 `data/apex-tracker.db`，gitignore；无原生编译 |
| 调度 | setInterval | 每 4 分钟一轮，玩家按索引错峰 |
| 缓存 | 进程内 Map＋TTL | 地图轮换、热点查询 |
| 会话 | HttpOnly Cookie 签名会话 | 无第三方依赖 |
| 图片 | 种子 JSON 中 URL（静态资源/CDN），canvas 前端绘制卡片 | 无需图片上传服务 |
| 部署 | Node 18+ ＋ pm2/systemd ＋ Caddy(HTTPS) | 常驻服务器 |

**前端框架备选**：若想进一步贴合现有原生 JS 技能栈，可改「原生 HTML/CSS/JS ＋ Hono/Express 轻服务」，但 13 个页面手写成本高，且失去 SSR 分享页。默认 Nuxt 3。

---

## 2. 目录结构

```
apex tracker/
├── nuxt.config.ts
├── package.json
├── .env                      # MOZAMBIQUE_API_KEY、ADMIN_PASSWORD、TZ 等
├── seed/
│   ├── maps.json             # 地图 mapKey/别名/维基页标题/中文名
│   ├── legends.json          # 英雄 legendKey/别名/维基页标题/中文名
│   └── card-templates.json   # 三个预设布局模板演示配置
├── public/
│   └── assets/
│       ├── maps/             # seed 从维基下载的地图图（运行时自托管）
│       └── legends/          # seed 从维基下载的英雄立绘/头像（运行时自托管）
├── server/
│   ├── db/
│   │   ├── schema.ts         # 建表 SQL
│   │   └── index.ts          # better-sqlite3 连接
│   ├── services/
│   │   ├── provider-adapter.ts  # 封装 Mozambique API（复用 index.html 逻辑）
│   │   ├── poller.ts            # setInterval 轮询调度
│   │   ├── diff.ts              # 快照差异计算（PRD 7.6）
│   │   ├── maps.ts              # 地图轮换同步与缓存
│   │   ├── cards.ts             # 卡片预览/生成/快照固化
│   │   └── admin.ts             # 管理端认证与会话
│   ├── plugins/
│   │   └── seed.ts           # 首次启动导入种子数据
│   └── api/
│       ├── public/…          # 见 §6 契约
│       └── admin/…           # 玩家管理、模板管理、同步状态
├── pages/                    # 前台页面（首页/地图轮换/玩家/卡片生成/分享）
├── components/               # 共享组件（Loading/Error/Empty/Stale、倒计时、卡片视觉等）
├── composables/              # useCountdown 等
├── utils/                    # 前端工具（时区、格式化）
├── layouts/                  # default 布局（顶部导航＋页脚，含数据更新时间与移动端折叠）
├── types/                    # Public API 契约类型（前后端共用字段）
├── assets/styles/            # 设计令牌 CSS
└── data/                     # SQLite 文件（gitignore）
```

---

## 3. 数据模型（SQLite 表）

沿用 PRD §8 实体，映射为表：

- `players`：id、uid、platform、displayName、slug、sourceNote、isPublic、pollingEnabled、status、createdAt
- `player_snapshots`：playerId、rank、rp、legendKey、killsTracker、damageTracker、capturedAt、providerVersion、qualityFlags
- `estimated_stat_changes`：id、playerId、source、detectedAt、intervalStartAt、intervalEndAt、mode、legendKey、killsDelta、damage、rpDelta、qualityFlags、idempotencyKey（唯一）
- `map_rotations`：mode、currentMapKey、nextMapKey、currentStartAt、currentEndAt、fetchedAt（可只保留最近一条/模式）
- `map_assets`：mapKey、providerAliases(JSON)、officialZhCnName、fallbackName、imageUrl、thumbnailUrl
- `legend_assets`：legendKey、providerAliases(JSON)、officialZhCnName、portraitUrl、avatarUrl
- `card_templates`：name、layoutPreset、aspectRatio、backgroundUrl、colors(JSON)、status、sortOrder、isDefault
- `generated_cards`：shareId、playerId、rangeStart、rangeEnd、snapshotJson、templateSnapshot、createdAt
- `admin_users`：account、passwordHash、status、lastLoginAt

> 沿用 PRD 关键约束：`generated_cards` 保存生成时的数据与模板快照，历史分享卡不受后续修改影响。

---

## 4. 后端设计

### 4.1 Provider Adapter

单模块封装 Mozambique API，隔离认证、字段与错误码：

- 认证：`Authorization` Header（默认，避免 URL 记录密钥）＋ `player`/`platform` 参数，平台统一映射为 `PC`；
- 复用现有 `index.html` 已验证的归一化逻辑（字段名、错误 `{"Error":…}` 处理、超时与降级）；
- 归一化输出内部快照结构：rank、rp、legendKey、killsTracker、damageTracker（若有）、capturedAt、providerVersion、qualityFlags；
- 保留原始响应摘要字段用于排错。

### 4.2 轮询调度（poller.ts）

- setInterval 每 4 分钟触发一轮；对 `pollingEnabled` 玩家按索引错峰（每人偏移不同秒数），避免同一秒并发；
- 单轮串行请求或小并发（≤3），全局遵守 5 req/s；
- 429/网络失败：指数退避重试（上限 3 次），记录 qualityFlags；失败继续展示最近成功数据并标记同步延迟；
- 首次快照仅建立基线，不生成记录；
- 玩家停用后停止轮询。

### 4.3 差异计算（diff.ts）

完全复刻 PRD §7.6 规则：

1. 相邻有效快照比较，击杀增加时记录非负增量；
2. RP 变化在 `-1000 ~ +10000` 才记录；
3. 击杀＋RP 同区间合并为一条记录；
4. 均无变化不生成；
5. 异常 RP 记为数据异常，不生成正常记录；
6. tracker 回退/口径变化不计算负击杀，击杀增量为 `null`；
7. **伤害**：若 `damageTracker` 可用，与击杀同口径计算可信非负增量；不可用则 `null`；
8. 幂等键 `playerId + intervalStartAt + intervalEndAt + legendKey + 内容hash`，唯一约束防重复。

`EstimatedStatChange` 字段、语义与 PRD §7.7 一致（`source: 'estimated'`、`mayContainMultipleMatches: true`）。

### 4.4 地图同步

- 服务端定时请求 `/maprotation?version=2`，缓存到进程内 Map（TTL 略短于轮换周期），Public API 读取缓存；
- 保存模式、当前/下一地图、起止时间、抓取时间；失败时返回最近成功数据并标记延迟；
- 前端依据 `currentEndAt` 每秒倒计时，归零显示"正在更新"并触发一次刷新；**前端绝不自行推断下一张地图**。

### 4.5 种子数据导入（seed 插件）

- `maps.json`：`mapKey`、`providerAliases`、`pageTitle`（维基页标题）、`officialZhCnName`、`fallbackName`；
- `legends.json`：`legendKey`、`providerAliases`、`pageTitle`、`officialZhCnName`；
- 首次启动（表为空）自动导入；也提供 `npm run seed` 手动重跑（upsert 语义）；
- **图片来源（已确认）**：Apex Legends Wiki（Gamepedia，`apexlegends.fandom.com`）。seed 脚本调用 MediaWiki API 按页面标题解析主图，并下载到项目自身静态目录：

  ```
  GET https://apexlegends.fandom.com/api.php?action=query&titles=<pageTitle>&prop=pageimages&piprop=original|thumbnail&pithumbsize=512&format=json
  ```

  已验证：`Bloodhound` 返回 546×858 立绘 PNG；`World's Edge` 返回 1920×1080 地图图。下载后存 `public/assets/legends/` 与 `public/assets/maps/`，运行时从自家域名加载，不依赖外部热链；
- 图集随种子脚本一次性下载，后续新英雄/新地图只需在 JSON 中加一行并重跑 `npm run seed`；
- 授权与署名：维基内容为 CC BY-SA 3.0，私人小范围使用无碍；正式对外发布时在页脚与卡片底部保留"图片来自 Apex Legends Wiki"署名与链接；
- 后台地图/英雄页降级为**只读列表**（来源=种子数据），编辑功能 V1 不做。

### 4.6 管理端认证

- 独立 `/admin/login`；HttpOnly、Secure Cookie 会话；
- 初始管理员账号由环境变量或首次启动引导创建；
- 管理接口做同源保护与简单限流。

---

## 5. 前端设计

### 5.1 设计系统

复用 PRD §5.2 全部设计令牌（`#090D12` 背景、`#E3483E` 强调红、`#FF9D42` 辅助橙等），建立颜色/字体/间距/圆角/阴影/动效令牌文件。中文字体无衬线优先，数字用等宽/窄体。不做 Apex 官方 Logo。

### 5.2 页面清单

前台（PRD §4.1 全部保留）：

1. `/` 首页
2. `/maps` 地图轮换
3. `/players` 玩家列表
4. `/players/:slug` 玩家战绩
5. `/cards/create` 卡片生成器
6. `/cards/:shareId` 分享页

后台（PRD §4.2，地图/英雄页降级为只读）：

1. `/admin/login`
2. `/admin` 概览（Provider 状态、玩家数、最近同步状态）
3. `/admin/players` 玩家管理（绑定/编辑/停用/立即同步/公开开关）
4. `/admin/maps` 地图资源（只读列表）
5. `/admin/legends` 英雄资源（只读列表）
6. `/admin/card-templates` 卡片模板管理（预设布局＋背景图＋颜色，无拖拽）

响应式：1440px 主设计，兼容 1280px 与 390px；手机端卡片预览移到配置项之后；点击区域 ≥44×44px。

### 5.3 Mock 策略

- 阶段 M1/M2 通过 `.env` 开关 `MOCK=true`，`server/api/*` 返回固定 Mock 数据；
- **Mock 字段与 Public API 契约完全一致**（含 `null` 语义、`dataFreshness`、`lastUpdatedAt`）；
- 切换 `MOCK=false` 即接入真实数据，前端零改动。

### 5.4 卡片生成与 PNG（前端 canvas）

- 预览：页面内 HTML/CSS 按模板渲染（矢量、清晰）；
- 下载：同尺寸 canvas 绘制——三种预设布局（`hero-focus` / `rank-focus` / `squad-grid`）、背景图、文字色，输出 1080×1350（默认）或 1080×1920；
- 中文渲染注意：canvas 使用系统无衬线字体栈，绘制前 `document.fonts.load` 保证字体就绪；`textBaseline` 统一处理；
- 聚合逻辑（RP 变化、总击杀、英雄集合、总伤害可用性）走服务端 `POST /api/public/cards/preview` 计算，前端只做渲染；
- 降级：不支持 canvas 的环境提供"复制分享链接"。

---

## 6. Public API 契约

完全沿用 PRD §9，字段不变（前端 Mock 与后端实现共用同一契约）：

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| GET | `/api/public/map-rotations` | 各模式地图轮换 |
| GET | `/api/public/players` | 公开玩家列表与搜索 |
| GET | `/api/public/players/:slug` | 玩家概览 |
| GET | `/api/public/players/:slug/changes` | 估算战绩变化 |
| GET | `/api/public/card-templates` | 启用模板 |
| POST | `/api/public/cards/preview` | 日期范围统计预览 |
| POST | `/api/public/cards` | 固化快照并生成分享卡 |
| GET | `/api/public/cards/:shareId` | 分享卡数据 |

统一要求：时间 ISO 8601、缺失数值明确 `null`、返回 `dataFreshness`/`lastUpdatedAt`、不返回 UID/Provider 原始响应/API Key/队列信息、错误含稳定业务码与中文提示。

---

## 7. 实施阶段与验收

| 阶段 | 内容 | 验收 |
| --- | --- | --- |
| **M0 脚手架** | Nuxt 3 工程、SQLite schema、种子数据、设计令牌 | 空库启动自动导入；`npm run seed` 可重复执行 |
| **M1 前台页面**（Mock） | 首页、地图轮换、玩家列表/详情、变化记录、卡片生成器、分享页；状态组件齐备 | 从首页到下载模拟卡片全程可点击；伤害缺失均显示"暂无数据"；三视口可用 |
| **M2 后台页面**（Mock） | 登录、概览、玩家管理、只读资源页、模板管理 | Mock 下完成新增/编辑/停用/启停/预览交互 |
| **M3 后端链路** | provider-adapter、setInterval 轮询、差异计算、地图同步、管理端认证 | 测试玩家完成基线＋第二次快照生成一条幂等估算记录；限流退避生效；`MOCK=false` 下前台全部真实数据 |
| **M4 卡片与联调** | 前端 canvas PNG、分享页、真实模板配置 | 单日/日期范围卡可下载 1080×1350 PNG；空范围禁止生成；历史卡不受模板修改影响 |
| **M5 部署与回归** | pm2/systemd 常驻、Caddy HTTPS、SQLite 备份、三视口回归 | 服务器重启自恢复；桌面/手机回归通过；验收清单（PRD §14）逐项勾选 |

> 伤害字段在 M3 开始时做一个 15 分钟 spike：确认 `/bridge` 响应中的累计伤害字段，决定是否启用伤害估算（推荐启用，否则按 PRD 恒 `null`）。

---

## 8. 部署方案

- 服务器：本机常开或最低配 VPS（Linux，1GB 内存足够）；
- 进程：pm2 或 systemd 托管 Nuxt 产物，`restart=always`；
- 反代：Caddy 自动 HTTPS；
- 环境变量：`MOZAMBIQUE_API_KEY`、`ADMIN_PASSWORD`、`TZ=Asia/Shanghai`、`DATA_DIR`；
- 备份：cron 每日 `sqlite3 data/apex-tracker.db ".backup"` ＋ 可选异地同步；升级前先备份再跑迁移；
- 图片：地图/英雄图部署为静态资源或引用 CDN，通过种子 JSON 配置。

---

## 9. 风险清单

| 风险 | 影响 | 应对 |
| --- | --- | --- |
| canvas 中文/字体渲染异常 | 卡片文字错位 | 绘制前 `document.fonts.load`；导出用同一字体栈；截图回归 |
| 上游 API 不稳/改字段 | 数据缺失 | Provider Adapter 隔离＋原始响应摘要；失败回退最近数据 |
| 图片版权 | 合规 | 种子数据正式公开前人工确认来源与使用权 |
| 时区聚合边界 | 卡片日期归属偏差 | 聚合时区由环境变量配置（默认 Asia/Shanghai 中国时区），记录时间明确为快照检测时间 |
| 单进程全挂了 | 地图/战绩都不可用 | 常驻进程 watchdog；数据仍在 SQLite，重启即恢复 |
| 轮询被限流 | 数据延迟 | 错峰＋退避＋失败标记；界面只显示"数据同步延迟" |

---

## 10. 可复用资产

现有 `index.html` 中已验证的代码直接迁移进 `provider-adapter`：

- Mozambique `/bridge` 的字段解析与归一化；
- `{"Error":…}` 错误处理与超时降级链逻辑；
- 平台映射（origin/steam→PC 等，V1 固定 PC）；
- 本地 `server.js`/`server.py` 仅作开发期代理参考，V1 正式链路全部走服务端 adapter，不再需要浏览器跨域。

---

## 11. 待确认

- 前端框架默认 **Nuxt 3**；如需退回原生 HTML＋轻 Node 服务，改目录结构与 §7 阶段即可；
- 聚合时区默认 **Asia/Shanghai（中国时区）**，由 `TZ` 环境变量覆盖；
- 地图/英雄图片来源已定为 Apex Legends Wiki（详见 §4.5）；图集入库前会在本地抽查若干张，确认尺寸与内容后正式启用。
