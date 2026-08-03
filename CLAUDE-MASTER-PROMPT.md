# Claude Code 总执行提示词

正常情况下直接运行：

```text
/apex-build
```

若 Skill 未被识别，将以下内容粘贴到 Claude Code：

请完整实现当前仓库中的 Apex Friends Tracker V1.0。

先读取 `CLAUDE.md`、`AGENTS.md`、`docs/prd.md`、项目交接文件、决策日志、Provider 清单、UI 规范、页面规范和五张黄金案例。

要求：

1. 创建并持续维护 `docs/implementation-state.md`。
2. 先完成 Provider Spike，不编造接口、字段或权限。
3. 无真实 Key 时使用 Fixture Provider 继续全部开发。
4. 按阶段 0—8 实施，每阶段独立验收和 Commit。
5. 使用专用子代理处理 Provider 调研、浏览器视觉审查、代码审查和安全审查。
6. 前端使用真实组件和响应式布局，不把黄金案例图片作为背景。
7. 每个公共页面用 Playwright 在 1672×941 和 390×844 下实际检查并至少修正两轮。
8. 每阶段运行 lint、typecheck、test、build；页面阶段运行 Playwright。
9. 外部阻断记录到 `docs/provider/external-blockers.md`，随后实现降级路径。
10. 不读取或提交 `.env`，不直接推送 main，不执行危险 Git 或数据库重置。
11. 在上下文接近限制或会话结束前，先更新状态文件并提交当前已验证阶段。
12. 最终生成架构、API、部署、备份、视觉对比和逐条 PRD 验收报告。

持续工作到当前可完成阶段全部通过；只有真实外部依赖才标记阻断。
