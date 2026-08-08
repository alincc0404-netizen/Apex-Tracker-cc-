# ApexTracker V1.0.0

面向少量好友的 Apex Legends 查询站点：地图轮换、玩家战绩估算、战绩总结卡片。

- 依据：`ApexTracker_V1.0.0_PRD.md`、`ApexTracker_V1.0.0_实施计划.md`
- 技术栈：Nuxt 3（Vue 3）＋ SQLite（`node:sqlite`，需 Node ≥ 22.13）＋ 进程内 setInterval 轮询
- 数据源：Apex Legends Status API（Mozambique，`api.mozambiquehe.re`）
- 图集来源：Apex Legends Wiki（Gamepedia，CC BY-SA 3.0，对外发布需署名）

## 常用命令

```bash
npm install            # 安装依赖
npm run dev            # 开发启动 http://localhost:3000
npm run seed:assets    # 从维基下载地图/英雄图集 -> public/assets/
npm run seed:db        # 将 seed/maps.json 等写入 SQLite（upsert）
npm run seed           # 上图集 + 入库一步到位
npm run build && npm run preview   # 生产构建/预览
```

## 目录结构（M0）

```
server/db/        SQLite 连接与 schema（建表：players、snapshots、changes、assets…）
server/services/  种子导入、Provider Adapter(规划)、轮询(规划)、差异计算(规划)
server/plugins/   首启种子导入插件
server/api/       /api/health、/api/public/*（Mock 阶段返回固定数据，契约见 PRD §9）
pages/            前台页面：首页、地图轮换、玩家列表/详情、卡片生成器、分享页
components/       共享组件（状态块、倒计时、玩家卡、变化记录、地图卡、卡片视觉）
composables/      useCountdown 等
utils/            前端时区/格式化工具（Asia/Shanghai）
layouts/          默认布局（顶部导航＋页脚）
types/            Public API 契约类型
assets/styles/    设计令牌 CSS
seed/             maps.json / legends.json / card-templates.json / 图集下载脚本
public/assets/    图集（seed 下载，运行时自托管）
```

## 环境变量

复制 `.env.example` 为 `.env`。当前 `.env` 已配置：

- `MOZAMBIQUE_API_KEY`：Mozambique API Key（真实模式必需）
- `TZ=Asia/Shanghai`：聚合时区
- `ADMIN_ACCOUNT` / `ADMIN_PASSWORD`：后台管理员账号与密码（未设置时默认 `admin` / `admin123`）
- `BOOTSTRAP_PLAYERS`：引导绑定玩家，格式 `identifier:显示名,identifier2:显示名2`。identifier 纯数字按 UID；填 EA/Origin 名会**自动解析为真实数字 UID 后落库**（解析失败时按名字兜底）。启动时校正已有同名玩家的绑定标识（EA 名 → 数字 UID）。

后台入口 `/admin/login`，独立侧边栏，不暴露前台导航。登录失败可运行 `npm run admin:reset` 重置管理员。

## 当前进度

- [x] M0 脚手架：Nuxt 工程、SQLite schema、种子数据、图集下载
- [x] M1 前台页面（Mock）：首页、地图轮换、玩家列表/详情、卡片生成器、分享页全部可用
- [x] M2 后台页面（Mock）：独立后台（登录/侧边栏），概览、玩家管理、只读资源、卡片模板管理
- [x] M3 后端链路：Provider Adapter、setInterval 轮询、快照差异计算与幂等、地图轮换同步、Public/Admin API 改读 SQLite、管理员 scrypt 落库；**已用真实 API Key 联调验证**
- [x] M4 卡片与视觉：canvas PNG、快照固化均已就位；真实模式下卡片随战绩变化自动可生成
- [x] M5 部署：pm2（`ecosystem.config.cjs`）/ systemd（`deploy/apex-tracker.service`）/ Caddy（`deploy/Caddyfile`）/ 数据库备份（`npm run backup:db` + `deploy/backup.*`）；完整步骤见 **`deploy/README.md`**

## 数据模式（M3 起）

- **真实模式**：配置 `MOZAMBIQUE_API_KEY`（已写入本地 `.env`）后进入真实数据，启动即开始轮询（默认每 4 分钟，`POLL_INTERVAL_MIN` 可调，遵守 5 req/s）。后台绑定玩家（UID 或 Origin 名）后即可拉取真实快照。
- **演示模式**：未配置 `MOZAMBIQUE_API_KEY` 时，启动自动把演示玩家/快照/估算记录导入 SQLite，不启用真实轮询；前台/后台/建卡均可完整演示。

## 真实 API 联调备注（2026-08-07）

- 已验证：`/bridge?uid=…&version=5&merge=1` 的累计击杀/伤害在**顶层 `total`**（`{name,value}`），不在 `global.total`（该字段可能是空数组）；段位在 `global.rank`。解析器已按真实结构适配。
- 新内容兜底：英雄 Axle 已加入种子（有立绘，中文名待核对）；地图 Monument/Estates 维基无 lead image，走英文兜底名+占位图（可后续补）。

## 注意

- Node 版本要求 ≥ 22.13（使用内置 `node:sqlite`，无原生编译依赖）。
- 数据库文件在 `data/apex-tracker.db`（gitignore）；备份即复制该文件。
- 项目位于 OneDrive 同步目录，`node_modules/` 与 `.nuxt/` 已 gitignore，但仍建议在系统设置中排除同步这两个目录。
- 旧版单文件应用 `index.html` / `server.js` / `server.py` 保留作参考，V1 完成后可清理。
