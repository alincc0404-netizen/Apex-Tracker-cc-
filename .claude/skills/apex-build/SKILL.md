---
name: apex-build
description: 从零按阶段完成 Apex Friends Tracker V1.0，包括 Provider Spike、前后端、后台、对局、客户端、测试和部署。
disable-model-invocation: true
effort: max
---

完整执行 Apex Friends Tracker V1.0。

## 启动

1. 阅读：
   - `CLAUDE.md`
   - `docs/prd.md`
   - `docs/project-handoff.md`
   - `docs/decision-log.md`
   - `docs/required-inputs.md`
   - `docs/provider/provider-spike-checklist.md`
   - `docs/ui/design-system.md`
   - `docs/ui/component-inventory.md`
   - `docs/ui/page-specs/`
   - `docs/ui/golden/`
2. 检查当前分支；若在 `main`，创建 `feat/v1-initial-build`。
3. 创建或更新 `docs/implementation-state.md`。
4. 创建 `docs/implementation-plan.md`，写清阶段、依赖、验收、测试和 Commit。

## 阶段

按顺序完成：

0. Provider Spike。
1. pnpm Monorepo、Nuxt、NestJS、Prisma、PostgreSQL、Redis、BullMQ、Docker Compose、Caddy、配置、日志、Health、OpenAPI、CI。
2. 设计系统、标准 DTO、Fixture/Mock Repository。
3. 公共前端全部路由、状态和视觉验收。
4. 管理员登录、玩家绑定、同步、对局、商店、Collector、审计后台。
5. Provider Adapter、快照、队列、缓存、限流、退避、熔断和降级。
6. API/CLIENT/MANUAL 对局、指纹、去重、字段级合并、完整性、Rank 变化和统计。
7. Windows Electron 客户端 MVP。
8. 单元、集成、契约、E2E、视觉回归、生产部署、备份、恢复、回滚和验收。

## 子代理

- 阶段 0 使用 `provider-researcher`。
- 每个公共页面完成后使用 `ui-visual-auditor`。
- 每阶段完成后使用 `code-reviewer`。
- 阶段 4—8 的安全相关改动使用 `security-reviewer`。
- 不让多个代理同时修改相同文件。

## 每阶段完成定义

1. 完成功能和测试。
2. 运行：

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

页面阶段还运行 Playwright。

3. 修复失败。
4. 更新 `docs/implementation-state.md`。
5. 创建独立 Commit。
6. 继续下一阶段。

## 长任务管理

- 上下文接近限制前，必须先更新状态文件和提交已验证内容。
- 新会话通过 `/apex-resume` 继续。
- 不重新实现已经标记 DONE 的阶段。
- 外部接口不可用时标记 `BLOCKED_EXTERNAL`，完成 Fixture、缓存或手工降级后继续。
- 不等待用户提供非必要资源。

## 最终产物

完成 PRD 要求的全部报告，并让以下命令可启动生产环境：

```bash
cp .env.example .env
docker compose up -d --build
```
