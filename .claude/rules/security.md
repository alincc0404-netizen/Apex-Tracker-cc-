---
paths:
  - "apps/api/src/**/*auth*"
  - "apps/api/src/**/*collector*"
  - "apps/api/src/**/*upload*"
  - "docker/**/*"
  - "Caddyfile"
  - "docker-compose*.yml"
---

# 安全规则

- 不读取、打印或提交 `.env`。
- 密码 Argon2id；Cookie HttpOnly、Secure、SameSite。
- 管理写接口有鉴权、CSRF/来源控制、限流和审计。
- Collector 令牌只存哈希，可撤销且只能写绑定玩家。
- 文件上传校验大小、MIME、扩展、路径和内容。
- 公共响应不包含 EA UID、Provider ID、原始响应、管理员和令牌。
- 生产日志脱敏 Authorization、Cookie、Token、UID 和密钥。
