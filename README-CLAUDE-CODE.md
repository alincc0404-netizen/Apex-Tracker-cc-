# Apex Friends Tracker — Claude Code 启动包

本目录已经包含完整 PRD、五张前端黄金案例、Claude Code 项目记忆、权限配置、专用 Skills、审查子代理和 Playwright MCP 配置。

## 推荐环境

Windows 用户优先使用：

- Windows 10/11；
- Git for Windows；
- Node.js 20 LTS；
- pnpm；
- Docker Desktop；
- Claude Code 最新稳定版；
- VS Code + Claude Code 扩展，或 Claude Code CLI。

本项目也可在 WSL2 开发。不要同时在 Windows 路径和 WSL 路径中操作同一份仓库。

## 首次启动

### 1. 安装 Claude Code

PowerShell：

```powershell
irm https://claude.ai/install.ps1 | iex
claude --version
```

或：

```powershell
winget install Anthropic.ClaudeCode
```

### 2. 创建仓库和功能分支

```powershell
git init
git checkout -b feat/v1-initial-build
```

将本启动包全部内容复制到仓库根目录。

### 3. 准备本地配置

```powershell
Copy-Item .env.example .env
Copy-Item CLAUDE.local.example.md CLAUDE.local.md
```

- `.env` 存放密钥，禁止提交。
- `CLAUDE.local.md` 只填写非密钥的本机信息，例如测试 EA ID、开发端口、域名和服务器规格。
- 不要把 API Key、SSH 私钥、Cookie 或密码写入 Markdown。

### 4. 启动 Claude Code

在仓库根目录执行：

```powershell
claude
```

首次进入后依次执行：

```text
/doctor
/context
/mcp
```

确认：

- `CLAUDE.md` 已加载；
- `.claude/skills/` 可见；
- `.claude/agents/` 可见；
- `playwright` MCP 已批准并连接。

### 5. 开始完整开发

输入：

```text
/apex-build
```

Claude Code 会先阅读需求、创建实施状态文件、完成 Provider Spike，然后按阶段开发。

## 中断后继续

同一目录中可执行：

```powershell
claude -c
```

或者新建会话后输入：

```text
/apex-resume
```

Claude 必须读取 `docs/implementation-state.md`、Git 状态和最新测试结果，从第一个未完成阶段继续，而不是重新规划。

## 验收

开发阶段完成后输入：

```text
/apex-verify
```

它会运行质量门禁、启动应用、使用 Playwright 检查页面并更新验收报告。

## 权限原则

项目配置允许常用的读取、编辑、测试、构建和本地 Docker 命令，但：

- `git push` 需要你确认；
- 删除 Docker 卷需要你确认；
- `.env` 和常见密钥目录禁止 Claude 读取；
- 强推、硬重置、危险删除和数据库重置默认禁止；
- 不要使用 `--dangerously-skip-permissions`。

## 你需要提供的内容

开工前：

- 一个 Git 仓库；
- 一个用于 Provider 验证的 PC Steam/EA 账号 EA ID；
- 是否接受默认技术栈；
- Node、pnpm、Docker 可用。

接口阶段：

- 你申请到的第三方 API Key，放入本地 `.env`；
- 接口使用条款和额度信息；
- 几个朋友授权公开的 EA ID。

部署阶段：

- 域名或子域名；
- 服务器系统、CPU、内存、磁盘；
- Docker/Caddy/Nginx 使用情况；
- SSH 访问方式，由你在本机配置，不写入仓库；
- 备份目录和管理员账号名。

没有真实 API Key 时，Claude 必须使用 Fixture Provider 完成可运行产品，不得停止开发。
