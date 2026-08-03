@AGENTS.md

# Claude Code 项目指令

## 启动与恢复

- 开始任务前阅读 `docs/implementation-state.md`；文件不存在时先创建。
- 将当前阶段、已完成项、阻断项、测试结果、Commit 和下一步写入该文件。
- 会话恢复时先读取状态文件、`git status`、最近五个 Commit 和相关测试报告。
- 不得因上下文压缩或新会话而重新从零规划。
- 多步骤工作使用 `/apex-build`；中断后使用 `/apex-resume`。
- 只在真实外部阻断时询问用户，例如缺少 API 权限、域名或部署凭据。

## 委派

- 外部 Provider 调研交给 `provider-researcher`。
- 页面浏览器检查交给 `ui-visual-auditor`。
- 阶段完成后使用 `code-reviewer`。
- 鉴权、密钥、公共 DTO、上传和部署相关改动使用 `security-reviewer`。
- 子代理只返回结论和可执行问题，不在多个代理中并行修改同一文件。

## 实施节奏

- 一次只完成一个可验收阶段。
- 每阶段完成：测试 → 审查 → 修复 → 更新状态 → Commit。
- 不直接推送远程仓库。
- 本地验收通过前不部署服务器。
- 外部接口失败时完成 Fixture、缓存或手工录入降级路径。
- 页面必须通过 Playwright 实际打开检查，不能只看代码。

## Claude Code 使用

- 使用 `/run-skill-generator` 记录复杂的启动方法。
- 使用 `/verify` 验证运行中的应用，而不只依赖单元测试。
- 使用 `/code-review` 作为最终补充审查。
- 使用 `/context` 确认项目记忆已加载。
