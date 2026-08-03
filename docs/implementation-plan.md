# Apex Friends Tracker V1.0 实施计划

- 版本：V1.0
- 分支：`feat/v1-initial-build`
- 计划日期：2026-08-03
- 依据：`docs/prd.md`、`docs/project-handoff.md`、`docs/decision-log.md`

## 总原则

- 每个阶段独立 Commit，提交信息格式：`feat(阶段N): <描述>`。
- 每阶段结束运行 `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`；页面阶段追加 Playwright。
- 不直接推送 `main`；外部接口不可用时完成 Fixture/降级路径后继续。
- 冲突优先级：`decision-log > prd > project-handoff > page-specs > golden`。

## 阶段 0：Provider Spike（数据源可用性研究）

依赖：无。

- 使用 `provider-researcher` 子代理调研真实可用的 Apex 数据 Provider。
- 生成 `docs/provider/provider-spike.md`、`provider-field-mapping.md`、`provider-rate-limits.md`、`provider-terms.md`、`external-blockers.md`。
- 记录脱敏 Fixture 说明与可运行的探测脚本。
- 能力矩阵：玩家/Rank/UID、地图轮换、商店、对局、Predator 门槛。
- 判定：玩家+Rank 不可用 → 核心功能标记外部阻断但仍继续 Mock；地图不可用 → Fixture 继续；商店不可用 → 手工快照；对局不可用 → 客户端+人工补录。

验收：以上文档齐全，结论明确，无编造接口事实。

## 阶段 1：基础设施（Monorepo / 后端 / 数据库）

依赖：阶段 0（结论已定即可开始）。

- pnpm workspace Monorepo：`apps/web`（Nuxt 4）、`apps/api`（NestJS）、`apps/collector`（Electron+Vue3 占位）。
- `packages/contracts`（Zod DTO）、`packages/provider-core`、`packages/shared`、`packages/config`、`packages/ui`。
- Prisma schema（PRD §11 全部核心表）+ PostgreSQL + Redis + BullMQ。
- Docker Compose（web/api/worker/postgres/redis/caddy）、Caddyfile、`.env.example`。
- NestJS 模块骨架：Auth/Players/Ranks/Matches/Maps/Shop/Collectors/Providers/Sync/Stats/Status/Audit/Health。
- 配置校验、Pino JSON 日志、requestId、`/health/live`、`/health/ready`、OpenAPI。
- CI（GitHub Actions：lint/typecheck/test/build）。
- Fixture Provider 骨架。

验收：无真实 API Key 时可用 Fixture 启动完整站点骨架。

## 阶段 2：设计系统与标准 DTO / Fixture

依赖：阶段 1。

- 设计 Token（深色电竞数据面板，红/灰/黑，色值写入 Token）。
- 公共组件：`TechPanel`、`RankBadge`、`PlayerCard`、`MatchRow`、`MapRotationCard`、`ShopItemCard`、`DataFreshnessBadge`、`SourceBadge`、`CompletenessBadge`、`EmptyState`、`ErrorState`、`Skeleton`。
- 标准 DTO（`packages/contracts`，Zod 定义）与公共 API 返回结构 `{data, meta, error}`。
- Fixture 数据与 Mock Repository（与真实 Provider 同一接口）。

验收：设计系统单页（Story/预览页）展示全部组件；DTO 通过类型检查。

## 阶段 3：公共前端（全部路由 / 状态 / 视觉验收）

依赖：阶段 2。

- 路由：`/`、`/players`、`/players/:slug`、`/players/:slug/matches`、`/matches/:matchId`、`/maps`、`/shop`、`/status`。
- 首页五模块（地图轮换、Rank 排名、最近对局、商店精选、数据状态）。
- Pinia 状态管理；Loading/Empty/Error/Stale 状态完整。
- 每个公共页面用 `ui-visual-auditor` 浏览器验收，对照黄金案例，截图到 `artifacts/screenshots/`，检查 1672×941、1440×900、1280×800、768×1024、390×844。

验收：全部路由可访问，视觉差异≤两轮修正，Playwright 通过。

## 阶段 4：后台（登录 / 绑定 / 同步 / 对局 / 商店 / Collector / 审计）

依赖：阶段 3（前端骨架）。

- 管理员登录（Argon2id、HttpOnly Cookie、限流、7 天会话）、登出全部设备。
- 玩家 CRUD + EA ID 搜索候选 + UID 确认 + 首次同步 + 防重复绑定。
- 同步管理（状态/刷新/重试/暂停/切换 Provider）、对局管理（补录/修正/合并/拆分/软删除）。
- 商店管理（手工快照/JSON 导入/生效时间/复制/停用）。
- Collector 管理（一次性绑定码 10 分钟/设备令牌/撤销/每玩家 3 台）。
- 审计日志、写操作全记录。

验收：后台全部路由可用，权限正确，写操作有审计。

## 阶段 5：Provider Adapter（快照 / 队列 / 缓存 / 限流 / 降级）

依赖：阶段 1、4。

- `ProvidersModule` 统一调用第三方；PlayerStats/MatchHistory/MapRotation/Shop/RankThreshold Provider 接口。
- 快照表落库（player/rank/map/shop）、原始响应保留 90 天。
- BullMQ 定时任务（PRD §9.1 频率 + 随机抖动）、缓存（公共 30s/地图 60s/商店 5min）。
- 限流、指数退避、连续失败熔断、降级用最近成功快照。
- 数据状态页与后台同步页数据来源一致。

验收：定时任务幂等；Provider 失败不覆盖最近成功值；契约测试。

## 阶段 6：对局处理（指纹 / 去重 / 字段合并 / 统计）

依赖：阶段 5。

- 三层来源 API/CLIENT/MANUAL；外部 ID + 指纹（playerId+时间窗口+mode+map+legend）。
- 去重候选合并、字段级来源优先级、Rank 变化推断与 `estimated` 标记。
- 完整性分数、合并记录、完整性重算与统计聚合任务。
- Rank 趋势（24h/7d/30d/赛季）、今日/7 天变化、场均指标（仅用完整字段）。

验收：指纹/去重/合并单元测试通过；重复上传幂等；估算值标记。

## 阶段 7：Windows Electron 客户端 MVP

依赖：阶段 4（Collector API）。

- Electron + Vue3；一次性绑定码 → 设备令牌（仅存哈希）。
- 手工新建对局、截图选择与本地 OCR（可关闭）、预览确认、离线队列、幂等重试。
- Collector API：bind/heartbeat/matches/uploads/token rotate；设备撤销后失效。

验收：绑定→上传→离线重试→撤销全流程可用；不读游戏内存。

## 阶段 8：测试与生产部署

依赖：阶段 1—7。

- 单元/集成/契约/E2E/视觉回归测试全绿。
- 安全审查（`security-reviewer`）、备份/恢复脚本、Caddy HTTPS、生产 Compose。
- 部署/备份/恢复/回滚/运维文档、`docs/acceptance-report.md`。
- 交付物：README、AGENTS、docs 全套、Fixture、OpenAPI、CI、验收报告。

验收：`cp .env.example .env && docker compose up -d --build` 一键启动；验收报告逐项对照 PRD。
