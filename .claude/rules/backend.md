---
paths:
  - "apps/api/**/*.ts"
  - "packages/provider-*/**/*.ts"
  - "packages/contracts/**/*.ts"
  - "prisma/**/*"
---

# 后端规则

- NestJS 模块化单体。
- 第三方数据只能通过 Provider Adapter。
- DTO 使用 Zod/明确验证，并生成 OpenAPI。
- 原始响应与标准化数据分离。
- UTC 入库；查询有必要索引和分页。
- 写操作考虑事务、幂等、审计和并发。
- 同步失败不能覆盖最后成功快照。
- 公共 DTO 必须经过显式白名单映射。
