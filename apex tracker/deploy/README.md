# ApexTracker 部署指南（M5）

> 依赖：Node ≥ 22.13。数据源为 Apex Legends Status API，需 `.env` 中配置
> `MOZAMBIQUE_API_KEY`（真实模式）。应用启动时自动加载项目根目录 `.env`。

## 准备（两种平台相同）

在项目根目录：

```bash
npm ci                # 按 package-lock 精确安装（生产建议用 npm ci）
npm run build         # 生成 .output/
npm run seed          # 下载/确认图集并写入种子数据（assets + 地图/英雄/模板）
```

验证本地可运行：`node .output/server/index.mjs`，访问 `http://localhost:3000`。
后台入口 `/admin/login`。

---

## 方案 A：Windows 本机常驻

1. 构建（见上）。
2. 用 pm2 常驻：

```bash
npm i -g pm2
pm2 start ecosystem.config.cjs
pm2 save
```

   开机自启：pm2 的 `pm2 startup` 依赖 systemd（Linux），Windows 可用「任务计划程序」
   开机运行 `pm2 resurrect`。或者用 NSSM 把 `node .output/server/index.mjs` 注册为 Windows 服务。

3. 备份：任务计划程序每天运行 `deploy\backup.bat`（示例命令在文件头注释里）。
4. 日志：`pm2 logs apex-tracker`。

## 方案 B：Linux VPS

1. 部署代码到 `/opt/apex-tracker`（git clone / rsync，排除 `node_modules`、`.nuxt`、`.output`、`data`）。
2. 安装 Node 22（如 nvm 或 nodesource），然后按「准备」执行 `npm ci && npm run build && npm run seed`。
3. 后台常驻（二选一）：
   - **systemd**（推荐）：

     ```bash
     sudo cp deploy/apex-tracker.service /etc/systemd/system/
     sudo systemctl daemon-reload
     sudo systemctl enable --now apex-tracker
     ```

   - **pm2**：

     ```bash
     npm i -g pm2
     pm2 start ecosystem.config.cjs
     pm2 save && pm2 startup   # 按提示执行输出的 sudo 命令
     ```

4. 反向代理 + HTTPS（Caddy 自动签发证书）：

   ```bash
   sudo apt install caddy
   sudo cp deploy/Caddyfile /etc/caddy/Caddyfile   # 把域名替换成真实域名
   sudo systemctl reload caddy
   ```

5. 备份：`crontab -e` 添加 `30 3 * * * /opt/apex-tracker/deploy/backup.sh`
   （备份写入 `data/backups/`，保留 14 天）。

---

## 备份与恢复

- 备份产物：`data/backups/apex-tracker-<时间戳>.db`（SQLite 一致性快照）。
- 恢复：

  1. 停止应用（`pm2 stop apex-tracker` / `systemctl stop apex-tracker`）；
  2. 把备份文件复制为 `data/apex-tracker.db`（先备份当前损坏库）；
  3. 启动应用。

- 一键备份：`npm run backup:db`。

---

## 数据目录

默认数据库在项目根 `data/apex-tracker.db`。生产建议设置 `DATA_DIR` 到独立目录
（如 `/var/lib/apex-tracker`），把数据与代码分开，备份只需备份该目录。

---

## 上线前回归清单

**功能（HTTP 可达即可）**

- [ ] 首页 `/`：当前地图卡（含倒计时）、好友玩家、最近战绩变化、生成卡片入口
- [ ] 地图轮换 `/maps`：各模式当前/下一张地图与时间，倒计时每秒走动
- [ ] 玩家列表 `/players`：搜索、段位/RP/同步状态徽标
- [ ] 玩家详情 `/players/:slug`：概览 + 记录筛选（今天/近7天/近30天/自定义、英雄、RP 方向）
- [ ] 卡片生成 `/cards/create`：选玩家/日期/模板 → 预览 → 生成 → 跳转分享页
- [ ] 分享页 `/cards/:shareId`：卡片展示 + 下载 PNG + 复制链接
- [ ] 后台 `/admin`：Eris 登录 → 概览 → 玩家管理（同步/启停/公开）→ 模板管理
- [ ] 空范围禁止生成卡片、未知玩家/卡片 404

**视口（浏览器 DevTools 切换）**

- [ ] 1440px：桌面完整布局，导航全显示
- [ ] 1280px：无横向滚动，网格正常换行
- [ ] 390px：移动端导航折叠为汉堡菜单；卡片预览移到配置下方；表格横向滚动

**运维**

- [ ] 重启应用后数据仍在（SQLite 持久化），轮询自动恢复
- [ ] `npm run backup:db` 生成快照，且快照可用
- [ ] 服务器断电重启后服务自动拉起（systemd/pm2 自启）
- [ ] HTTPS 证书自动续期（Caddy）
