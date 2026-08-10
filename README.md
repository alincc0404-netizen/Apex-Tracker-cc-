# ApexTracker

ApexTracker 是一个基于 Nuxt 3、Vue 3、TypeScript 和 SQLite 的 Apex Legends 好友战绩与地图轮换应用。项目包含公开前台、管理员后台、Provider Adapter、轮询同步、战绩快照、RP 变化估算和分享卡片。

## 分支

- `main`：仓库基线与项目入口文档。
- `non-commercial`：当前非商业化产品线。
- `commercial`：商业化演进分支，用于加入商业运行所需的大量更新。

商业化开发请在 `commercial` 上进行，不要直接修改 `main`。

## 目录

实际 Nuxt 应用位于 [`apex tracker/`](<apex tracker/>)。

- `apex tracker/pages/`：公开页面与管理员页面
- `apex tracker/components/`：页面组件和视觉组件
- `apex tracker/server/api/`：公开 API 与管理员 API
- `apex tracker/server/services/`：Provider、同步、轮询、差异计算和业务服务
- `apex tracker/server/db/`：SQLite 连接、schema 和数据访问层
- `apex tracker/assets/styles/`：设计 Token 与全局样式
- `apex tracker/deploy/`：systemd、PM2、Caddy、Nginx 与备份配置
- `docs/`：实施计划、Provider 字段映射和技术记录

## 环境要求

- Node.js `>=22.13.0`
- npm
- SQLite `node:sqlite`（随 Node.js 提供）

## 本地运行

```bash
cd "apex tracker"
npm ci
```

复制环境变量文件：

```bash
# macOS / Linux
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

本地建议使用独立数据库目录，并设置自己的管理员密码：

```dotenv
DATA_DIR=./data-dev
ADMIN_ACCOUNT=admin
ADMIN_PASSWORD=请设置本地密码
MOZAMBIQUE_API_KEY=
TZ=Asia/Shanghai
```

未配置 `MOZAMBIQUE_API_KEY` 时应用使用演示数据，不会执行真实 Provider 轮询。需要真实同步时，只在本地 `.env` 中配置 Key，不要提交或粘贴到聊天、日志和 Git。

启动开发服务：

```bash
npm run dev
```

常用地址：

- 前台：`http://localhost:3000/`
- 管理后台：`http://localhost:3000/admin/login`
- 健康检查：`http://localhost:3000/api/health`

## 常用命令

```bash
npm run dev                 # 开发服务
npm run build               # 生产构建
npm run start               # 启动生产构建
npm run preview             # 预览生产构建
npm run seed                # 下载素材并导入种子数据
npm run backup:db           # 备份 SQLite 数据库
npm run admin:reset         # 重置管理员账号
```

在包含 v1.2.0 工程检查的分支上，还可以运行：

```bash
npm run lint
npm run typecheck
npm run test
npm run test:integration
npm run playwright
```

测试必须使用独立的临时 `DATA_DIR` 或 fixture，不能连接生产数据库。

## 功能概览

- 地图轮换与地图素材展示
- 玩家公开列表、玩家详情和战绩变化
- RP、段位和最近英雄快照
- 战绩分享卡片生成与分享页面
- 管理员登录、玩家绑定、编辑、停用、同步和永久删除
- SQLite 事务删除关联快照、估算变化和生成卡片
- Provider 失败状态、延迟状态和最近成功数据保留

页面只消费标准化 DTO；第三方响应由 Provider Adapter 统一解析。公共 API 不应返回完整 UID、API Key、Cookie 或原始 Provider 响应。

## 部署

生产部署前先备份数据库，再构建并启动：

```bash
cd "apex tracker"
npm ci
npm run backup:db
npm run build
npm run start
```

生产环境应将 `DATA_DIR` 指向代码目录之外的持久化目录，并通过 systemd、PM2 或反向代理运行。详细配置见 [`apex tracker/deploy/README.md`](<apex tracker/deploy/README.md>)。

## 安全与商业化注意事项

- 不提交 `.env`、SQLite 数据库、真实 UID、API Key、Cookie 或测试账号。
- 管理员密码必须使用独立的高强度值。
- 永久删除不可恢复，生产操作前必须确认备份可用。
- 商业化上线前需要单独完成许可证、第三方素材授权、Provider 服务条款、隐私政策、数据保留和监控告警审查。
- 当前仓库未声明最终商业许可证；发布前请由项目所有者确定许可证和第三方依赖义务。

## 相关文档

- [应用说明](<apex tracker/README.md>)
- [部署说明](<apex tracker/deploy/README.md>)
- [Provider 字段映射](<docs/provider/provider-field-mapping.md>)
- [Provider Spike](<docs/provider/provider-spike.md>)
