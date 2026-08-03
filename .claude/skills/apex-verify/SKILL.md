---
name: apex-verify
description: 对 Apex Friends Tracker 执行完整质量门禁、浏览器视觉检查、安全审查和 PRD 验收更新。
disable-model-invocation: true
effort: high
---

执行完整验收：

1. 检查工作区和当前阶段。
2. 运行 lint、typecheck、unit、integration、contract、Playwright 和 build。
3. 启动所需服务；必要时使用 `/run-skill-generator` 记录稳定启动流程。
4. 委派 `ui-visual-auditor` 检查全部公共路由和关键后台路由。
5. 委派 `code-reviewer` 和 `security-reviewer`。
6. 修复阻断级和高风险问题后重新运行。
7. 更新：
   - `docs/visual-comparison-report.md`
   - `docs/frontend-implementation-report.md`
   - `docs/acceptance-report.md`
   - `docs/implementation-state.md`
8. 验收报告逐条标记 `PASS`、`FAIL` 或 `BLOCKED_EXTERNAL`，并附测试、日志和截图路径。
9. 不执行生产部署或 `git push`，除非用户另行明确要求。
