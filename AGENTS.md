# AGENTS.md

## 工作目标

从零完成 `Apex Friends Tracker V1.0`，并遵守：

- `docs/prd.md`
- `docs/project-handoff.md`
- `docs/decision-log.md`
- `docs/ui/design-system.md`
- `docs/ui/component-inventory.md`
- `docs/ui/page-specs/`
- `docs/ui/golden/`

冲突优先级：`decision-log > prd > project-handoff > page-specs > golden images`。

## 工作方式

1. 先阅读全部需求文件。
2. 先写实施计划，再写代码。
3. 先完成 Provider Spike。
4. 不得假设第三方接口可用。
5. 没有密钥时使用 Fixture/Mock 继续开发。
6. 每个阶段完成后运行检查并单独提交。
7. 不直接推送 `main`。
8. 不停留在空壳、伪代码或静态截图。

## 技术栈

- pnpm workspace
- Nuxt 4 / Vue 3 / TypeScript strict
- Tailwind CSS / Nuxt UI
- ECharts / Pinia / Zod
- NestJS / Prisma / PostgreSQL
- Redis / BullMQ
- Electron + Vue 3
- OpenAPI
- Vitest / Jest / Supertest / Playwright
- Docker Compose / Caddy

## 架构

- 模块化单体，不拆微服务。
- 第三方响应只能进入 Provider Adapter。
- 页面不得解析第三方 JSON。
- 前端只消费标准化 DTO。
- Fixture Provider 与真实 Provider 使用相同接口。
- 原始响应与标准化数据分离。
- UTC 入库，浏览器本地时间展示。

## 前端

- 五张图片仅作为视觉和布局参考。
- 禁止把图片设置为网页背景。
- 禁止大面积绝对定位拼图。
- 禁止逐页重复颜色、边框和间距。
- 所有主面板使用公共 `TechPanel`。
- 所有颜色使用设计 Token。
- 使用原创 Logo 和装饰，不直接复制官方 UI。
- 第一阶段使用 Mock Repository。
- 静态前端验收后再接真实 API。

## 公共安全

公共 DTO 不得返回：

- EA UID；
- EA ID；
- Provider Player ID；
- API Key；
- Collector Token；
- 原始第三方响应；
- 管理员信息。

## 密钥

- 不提交 `.env`；
- 不在代码中写 API Key；
- 不在日志打印 Authorization/Cookie/Token；
- Collector Token 只存哈希；
- 管理员密码使用 Argon2id；
- 写操作记录审计日志。

## 数据规则

- 缺失值显示 `--`，不能作为 0；
- 估算值必须标记；
- 同步失败不能覆盖最近成功值；
- 对局重复上传必须幂等；
- 对局采用字段级来源合并；
- 手工确认值优先于 API 和推断值。

## 浏览器视觉验收

每完成一个公共页面：

1. 启动开发服务器；
2. 打开对应路由；
3. 截取 1672 × 941；
4. 对照黄金案例；
5. 列出最大视觉差异；
6. 至少修正两轮；
7. 保存最终截图到 `artifacts/screenshots/`；
8. 检查 1440 × 900、1280 × 800、768 × 1024、390 × 844。

禁止只审查代码而不打开浏览器。

## 测试

阶段结束必须运行：

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

页面阶段还需运行：

```bash
pnpm playwright test
```

必须覆盖：

- Rank 变化计算；
- 对局指纹和去重；
- 字段来源优先级；
- 数据过期；
- 公共 DTO 脱敏；
- Collector 权限和幂等；
- 商店手工覆盖；
- Loading/Empty/Error/Stale 页面状态。

## Git

- 使用 `feat/v1-initial-build` 或其他功能分支；
- 每阶段单独 Commit；
- 不删除失败测试；
- 不提交真实 UID、密钥、Cookie、截图隐私内容；
- 最终生成实施报告和验收报告。
