# ApexTracker Agent Instructions

## 工作目标

当前功能分支用于完成 ApexTracker v1.2.0 后台 UI 重构与玩家管理修复。实际应用目录是 `apex tracker/`。

需求依据：

- `docs/prd.md`
- `docs/project-handoff.md`
- `docs/decision-log.md`
- `docs/ui/design-system.md`
- `docs/ui/component-inventory.md`
- `docs/ui/page-specs/`
- `_codex_input/PRD-ApexTracker-Frontend-Refactor-v1.0.0.md`
- `_codex_input/PRD-ApexTracker-Admin-UI-and-Management-Fixes-v1.0.0.md`

冲突优先级：`decision-log > prd > project-handoff > page-specs > PRD > golden images`。

## 工作边界

- 不在 `main` 上开发。
- 不自动 push、创建 PR、合并或修改 `main`。
- 每个 P0-P4 阶段单独提交。
- v1.2.0 复用前台 v1.1.0 的设计 Token，不引入第二套 UI 框架。
- 保留现有 Provider Adapter、轮询算法、SQLite、diff 算法和公共 API 兼容性。
- 先修玩家编辑、删除、真实同步和错误回滚，再重构后台 UI。
- 不提交 `.env`、SQLite 数据库、真实 UID、API Key、Cookie、测试账号、`_codex_input/` 或临时文件。

## 技术与数据规则

- Node.js >= 22.13，使用 npm；应用根目录为 `apex tracker/`。
- 使用 Nuxt 3、Vue 3、TypeScript strict、SQLite `node:sqlite`、Vitest、Playwright。
- 第三方响应只能进入 Provider Adapter；页面只消费标准化 DTO，不解析第三方 JSON。
- Fixture Provider 与真实 Provider 使用相同接口；生产手动同步必须调用真实 Provider Adapter，不得伪造 success。
- UTC 入库，浏览器本地时间展示。
- 缺失值显示 `--`，不能当作 0；同步失败不能覆盖最近成功快照。
- 公共 DTO 不得返回完整 UID、EA ID、Provider Player ID、API Key、Collector Token、原始响应或管理员信息。
- `rank`、`rp`、最近英雄来自最新快照，只读，不可由后台资料编辑写入。
- 编辑显示名不得改变稳定 slug。
- 停用与删除不同；删除必须使用单个 SQLite 事务清理 `generated_cards`、`estimated_stat_changes`、`player_snapshots`、`players`，失败完整回滚。
- 测试必须使用独立临时 `DATA_DIR` 或 fixture，禁止使用生产数据库。

## 视觉与浏览器验收

- 后台复用前台 `assets/styles/design-tokens.css` 中的统一 Token。
- 960px 以下使用移动管理卡、抽屉和对话框，不依赖超宽表格。
- 必须实际启动浏览器检查后台路由和公共页面，不只审查代码。
- 必须保存并检查 `1440x900`、`1024x768`、`768x1024`、`390x844` 四档截图；前台既有验收尺寸也不得回归。
- 检查 loading、empty、filter no result、error、stale、session expired、write in progress 状态。

## 阶段检查

应用目录内至少运行：

```bash
npm run lint
npm run typecheck
npm run test
npm run test:integration
npm run playwright
npm run build
```

阶段完成后核对 `git diff --check`、测试输出和提交内容。失败测试不得删除或绕过。

## 安全

- 不在日志输出 Authorization、Cookie、Token、API Key 或完整 UID。
- 管理员密码使用 Argon2id。
- 写操作需有可见成功、失败和进行中反馈；失败后以服务端状态为准。
