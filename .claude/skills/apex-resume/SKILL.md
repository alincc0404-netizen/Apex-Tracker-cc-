---
name: apex-resume
description: 从实施状态、Git 和测试结果恢复 Apex Friends Tracker 的长任务，继续第一个未完成阶段。
disable-model-invocation: true
effort: high
---

恢复项目开发：

1. 阅读 `CLAUDE.md` 和 `docs/implementation-state.md`。
2. 运行 `git status`、`git log -5 --oneline` 和必要的差异检查。
3. 查看当前阶段的计划、报告、测试和外部阻断。
4. 验证状态文件与仓库是否一致；不一致时先修正状态文件。
5. 从第一个 `IN_PROGRESS`、`PARTIAL` 或 `NOT_STARTED` 的验收项继续。
6. 不重新创建已完成工程，不覆盖可用实现。
7. 当前阶段完成后执行质量门禁、审查、状态更新和 Commit。
8. 有余力则继续下一阶段；上下文不足前先保存可恢复状态。
