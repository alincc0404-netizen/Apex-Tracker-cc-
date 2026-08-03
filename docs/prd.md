# Apex Friends Tracker V1.0 产品需求文档（Codex 开发版）

- 文档版本：V1.0
- 文档日期：2026-08-03
- 产品类型：小范围公开只读的《Apex 英雄》战绩与游戏信息站
- 使用规模：默认 1 名管理员、最多 20 名绑定玩家
- 支持平台：PC Steam / EA App
- 部署方式：用户自有服务器与域名，Docker Compose 部署
- 默认语言：简体中文
- 项目代号：`apex-friends-tracker`

---

## 1. 产品概述

### 1.1 产品定位

建设一个供本人和少量朋友日常使用的《Apex 英雄》数据网站。

网站公开展示管理员预先绑定的全部玩家，不允许访客自行搜索、绑定或添加账号。网站主要展示：

1. 当前地图轮换与下一张地图；
2. 当前商店商品详情；
3. 所有绑定玩家的当前段位与 Rank 分数；
4. 玩家 Rank 分数变化趋势；
5. 玩家最近对局记录与单局详情；
6. 小范围好友之间的战绩对比；
7. 数据更新时间、数据来源和数据完整性状态。

系统采用“第三方 API 优先、本地客户端补充、人工录入兜底”的数据策略，并通过统一数据适配层隔离第三方接口，便于后续增加服务器状态、ALGS、排行榜、英雄数据、武器数据等功能。

### 1.2 核心目标

- 打开网页即可看到所有朋友的最新 Rank、近期对局、地图和商店。
- 玩家账号只能由管理员在后台绑定，前台不显示绑定入口、EA UID、设备令牌或 API 信息。
- 第三方接口变更或暂时不可用时，网站仍能显示最近一次成功数据。
- 精确单局记录可以由本地客户端上传并与 API 数据自动合并。
- 后端对外提供稳定的内部 REST API，后续新增 Apex 功能时无需重构核心系统。
- 使用一个代码仓库、一套 Docker Compose 和一条部署命令完成部署。

### 1.3 非目标

V1.0 不实现：

- 公开玩家搜索；
- 访客注册、登录和个人中心；
- 玩家自行绑定或解绑账号；
- 社区、评论、私信、组队招募；
- 商业化、广告、订阅和支付；
- 主机平台；
- 全服排行榜爬取；
- 游戏内覆盖层；
- 自动操作游戏、读取游戏内存或注入游戏进程；
- 依赖未授权抓包、绕过反作弊或调用私有 EA 接口；
- 保证第三方 API 数据永久可用或绝对准确。

---

## 2. 已确认需求与默认决策

### 2.1 已确认

- 使用者为本人及少量朋友。
- 公开网页展示所有已绑定玩家的数据。
- 玩家平台仅支持 PC Steam / EA App。
- 账号只能由管理员在后台绑定。
- 前台不提供账号绑定入口。
- 数据采集优先使用 API，客户端用于补充单局数据。
- 已有服务器和域名。

### 2.2 默认决策

未明确部分按以下规则开发：

- 初始只有一个管理员账号，但数据模型支持多个管理员。
- 最多支持 20 名启用状态玩家，不在代码中写死上限。
- 前台无需登录，任何知道网址的人都可查看。
- 玩家使用 EA UID 作为内部稳定标识，昵称仅用于展示。
- 时间统一以 UTC 入库，前端按浏览器本地时区显示。
- 前端中文优先，文本集中管理，保留国际化能力。
- 桌面端优先，同时适配手机浏览。
- Rank 默认指大逃杀排位；其他排位类型作为后续扩展。
- 标准化战绩长期保存；第三方原始响应默认保存 90 天。
- 数据过期时继续显示旧数据，并明确标注“数据可能已过期”。

---

## 3. 外部数据边界

### 3.1 总体原则

所有第三方数据必须通过后端 Provider Adapter 获取。前端和业务服务不得直接依赖任何第三方 JSON 字段。

系统必须定义以下接口：

```ts
interface PlayerStatsProvider {}
interface MatchHistoryProvider {}
interface MapRotationProvider {}
interface ShopProvider {}
interface RankThresholdProvider {}
```

每个 Provider 返回系统内部统一 DTO。更换服务商时不得修改页面组件、数据库核心表或公开 API 返回结构。

### 3.2 玩家与 Rank 数据

首选数据源为可提供 PC 玩家信息、EA UID、当前段位和 Rank 分数的第三方 Apex 数据 API。

要求：

- 后台首次绑定时可通过 EA ID 搜索候选账号；
- 管理员必须确认候选账号后才能保存；
- 保存后后续同步优先使用 UID，不持续依赖昵称；
- Steam 玩家也统一保存其关联 EA 身份；
- 保留 Provider 原始响应，方便接口字段变更时排查；
- Rank 同步失败时不得覆盖最近一次成功结果。

### 3.3 对局数据

对局数据采用三层来源：

1. `API`：第三方接口返回的对局或游戏会话；
2. `CLIENT`：本地采集客户端上传的单局记录；
3. `MANUAL`：管理员后台人工补录或修正。

数据来源优先级：

```text
CLIENT_CONFIRMED > MANUAL_CONFIRMED > API > ESTIMATED
```

系统应支持字段级合并，而不是简单整条覆盖。

例如：

- API 提供开始时间和 Rank 变化；
- 客户端提供英雄、击杀、助攻、伤害、名次和地图；
- 系统合并为一条完整对局。

每条对局必须显示：

- 数据来源；
- 完整性分数；
- 是否经用户或管理员确认；
- 是否存在估算字段。

### 3.4 地图轮换

展示模式：

- 大逃杀匹配；
- 大逃杀排位；
- Mixtape；
- 限时模式或其他 Provider 返回的模式。

每种模式展示：

- 当前地图；
- 当前轮换开始和结束时间；
- 剩余倒计时；
- 下一张地图；
- 后续至少两段轮换；
- 最近同步时间。

### 3.5 商店数据

商店属于不稳定外部数据，必须实现双数据源：

1. `REMOTE_PROVIDER`：经验证可用的商店接口；
2. `ADMIN_MANUAL`：管理员后台手工创建或导入当前商店快照。

远程接口不可用时：

- 不删除最近一次商店快照；
- 页面显示“商店数据更新时间”和“可能已过期”提示；
- 管理员可上传 JSON、填写表单或停用商店模块；
- 禁止通过页面解析或无约束爬虫作为唯一生产数据源。

商店商品字段：

- 商品名称；
- 商品类型；
- 所属英雄或武器；
- 稀有度；
- 主图；
- 价格；
- 货币类型；
- 捆绑内容；
- 开始和结束时间；
- 剩余时间；
- 数据来源；
- 外部商品 ID；
- 原始数据。

### 3.6 Predator 门槛

首页可展示 PC 平台当前 Predator 所需分数，以及绑定玩家距离门槛的差值。该模块不是 V1.0 核心阻断项，数据源缺失时可隐藏。

---

## 4. 用户角色与权限

### 4.1 访客

可访问：

- 首页；
- 玩家列表；
- 玩家详情；
- 对局列表；
- 对局详情；
- 地图轮换；
- 商店；
- 数据状态。

不可执行：

- 添加、修改、删除玩家；
- 查看 EA UID；
- 查看客户端令牌；
- 手动刷新第三方接口；
- 修改对局；
- 修改商店；
- 查看第三方 API Key；
- 访问管理日志。

### 4.2 管理员

可执行：

- 登录后台；
- 添加、绑定、编辑、停用和排序玩家；
- 设置玩家公开昵称、头像和简介；
- 触发单玩家或全部玩家刷新；
- 查看同步错误与 Provider 状态；
- 创建客户端绑定码；
- 撤销客户端设备；
- 补录、修正、合并和删除错误对局；
- 手工维护商店快照；
- 设置页面模块是否显示；
- 查看操作审计日志。

### 4.3 本地客户端设备

客户端不是网站用户账号。

每个客户端设备：

- 必须绑定到一个已存在玩家；
- 只能上传该玩家的数据；
- 不能修改玩家绑定关系；
- 不能读取其他玩家的私有配置；
- 使用短期上传令牌和可撤销设备密钥；
- 被管理员撤销后立即失效。

---

## 5. 信息架构

### 5.1 前台路由

```text
/
├─ /players
├─ /players/:slug
├─ /players/:slug/matches
├─ /matches/:matchId
├─ /maps
├─ /shop
└─ /status
```

### 5.2 后台路由

```text
/admin/login
/admin
├─ /players
├─ /players/new
├─ /players/:id
├─ /matches
├─ /shop
├─ /collectors
├─ /sync
├─ /settings
└─ /audit-logs
```

### 5.3 API 路由

```text
/api/v1/public/*
/api/v1/admin/*
/api/v1/collector/*
/api/v1/health/*
```

---

## 6. 前台页面需求

## 6.1 首页

首页按以下顺序显示。

### A. 顶部导航

- 站点名称和 Logo；
- 首页；
- 玩家；
- 地图；
- 商店；
- 数据状态；
- 移动端折叠菜单。

不显示：

- 登录按钮；
- 绑定按钮；
- 玩家搜索框；
- 管理后台入口。

管理员通过直接访问 `/admin` 登录。

### B. 当前地图轮换

每种模式独立卡片展示：

- 模式名称；
- 当前地图背景图；
- 当前地图名称；
- 剩余倒计时；
- 下一张地图；
- 后续轮换时间轴；
- 更新时间；
- 数据过期状态。

倒计时在前端本地计算，不每秒请求后端。

### C. 好友 Rank 排名

显示全部启用玩家，默认按当前 Rank 分数降序。

字段：

- 排名；
- 公开头像；
- 公开昵称；
- 当前英雄或最近使用英雄；
- 段位图标；
- 段位和分段；
- Rank 分数；
- 今日变化；
- 最近 7 天变化；
- 最近同步时间；
- 在线或游戏状态，仅在 Provider 能稳定提供时显示。

点击玩家进入玩家详情。

### D. 最近对局

默认展示全部朋友最近 20 条对局。

字段：

- 玩家；
- 时间；
- 模式；
- 地图；
- 英雄；
- 最终名次；
- 击杀；
- 助攻；
- 伤害；
- Rank 分变化；
- 数据来源标记；
- 完整性标记。

支持筛选：

- 玩家；
- 模式；
- 日期；
- 是否排位。

### E. 当前商店

首页只展示精选或即将结束的商品，最多 8 个。点击“查看全部”进入商店页。

### F. 数据状态

首页底部展示：

- 玩家数据最近更新时间；
- 地图更新时间；
- 商店更新时间；
- 是否存在外部服务异常；
- 免责声明。

---

## 6.2 玩家列表页

显示全部公开玩家卡片。

支持：

- 按 Rank 排序；
- 按最近活跃排序；
- 按公开昵称筛选；
- 卡片和紧凑列表两种视图。

不支持搜索未绑定玩家。

---

## 6.3 玩家详情页

### 顶部资料区

- 公开昵称；
- 头像；
- 平台标识：Steam 或 EA App；
- 当前段位；
- Rank 分数；
- 最近同步时间；
- 最近使用英雄；
- 数据状态。

不显示 EA UID、真实绑定账号、Provider 名称中的敏感参数。

### Rank 趋势

提供：

- 24 小时；
- 7 天；
- 30 天；
- 当前赛季。

图表字段：

- 时间；
- Rank 分数；
- 段位边界；
- 单次变化；
- 数据缺口。

### 近期摘要

按 7 天和 30 天显示：

- 对局数；
- 胜场；
- 前 5 次数；
- 场均名次；
- 场均击杀；
- 场均助攻；
- 场均伤害；
- Rank 净变化；
- 数据完整率。

只使用具备相应字段的对局计算指标，分母必须可追溯。

### 对局列表

分页显示，默认每页 20 条。

支持：

- 日期范围；
- 英雄；
- 地图；
- 模式；
- Rank 或非 Rank；
- 数据来源；
- 完整或不完整。

---

## 6.4 对局详情页

展示：

- 玩家；
- 开始和结束时间；
- 模式；
- 地图；
- 英雄；
- 最终名次；
- 队伍总击杀；
- 个人击杀；
- 助攻；
- 击倒；
- 伤害；
- 生存时间；
- Rank 赛前分数；
- Rank 赛后分数；
- Rank 变化；
- 队友；
- 武器，数据存在时显示；
- 数据来源；
- 完整性；
- 数据合并记录。

如多个已绑定玩家参与同一局，应尝试归并到同一 `match`，在详情页并列展示各玩家表现。

---

## 6.5 地图页

- 各模式当前地图；
- 后续 24 小时轮换；
- 时间轴；
- 浏览器本地时间；
- 地图图像；
- Provider 最后更新时间；
- 无数据时显示最近一次缓存。

---

## 6.6 商店页

按类别分组：

- 特色商店；
- 英雄皮肤；
- 武器皮肤；
- 捆绑包；
- 其他 Provider 返回分类。

支持：

- 按英雄筛选；
- 按稀有度筛选；
- 按货币筛选；
- 按结束时间排序。

商品卡展示：

- 图片；
- 名称；
- 稀有度；
- 价格；
- 捆绑内容摘要；
- 剩余时间；
- 更新时间。

---

## 6.7 数据状态页

公开展示：

- 玩家数据：正常、降级、过期；
- 地图：正常、降级、过期；
- 商店：正常、手动数据、过期；
- 对局：API 可用、客户端补充、仅人工；
- 最近一次成功同步；
- 最近一次失败时间；
- 简化后的错误原因；
- 免责声明。

不得展示 API Key、内部 URL、堆栈和服务器路径。

---

## 7. 后台需求

## 7.1 管理员登录

- 用户名和密码；
- 密码使用 Argon2id 哈希；
- 登录失败限流；
- 使用 HttpOnly、Secure、SameSite Cookie；
- 默认会话 7 天；
- 支持退出全部设备；
- 首次部署通过 CLI 创建管理员，不在数据库 Seed 中写默认密码。

## 7.2 玩家管理

玩家字段：

- 公开昵称；
- URL Slug；
- 公开头像；
- 简介；
- 平台；
- EA ID；
- EA UID；
- 第三方 Provider 玩家 ID；
- 是否启用；
- 首页排序；
- 是否展示在线状态；
- 是否展示对局；
- 创建时间；
- 更新时间。

绑定流程：

1. 管理员输入 EA ID；
2. 后端调用 Provider 搜索；
3. 返回候选账号及基础信息；
4. 管理员选择并确认；
5. 后端保存 UID；
6. 立即执行首次同步；
7. 创建玩家公开页面；
8. 不向前台返回绑定标识。

必须防止重复绑定同一 UID。

## 7.3 同步管理

显示：

- Provider 名称；
- 功能类型；
- 当前状态；
- 最近成功；
- 最近失败；
- 失败原因；
- 限流剩余量，Provider 返回时显示；
- 缓存年龄；
- 连续失败次数。

操作：

- 刷新单玩家；
- 刷新全部玩家；
- 刷新地图；
- 刷新商店；
- 重试失败任务；
- 暂停某 Provider；
- 切换 Provider 优先级。

手动刷新必须有冷却时间，避免接口滥用。

## 7.4 对局管理

管理员可：

- 新建对局；
- 编辑对局；
- 标记无效；
- 合并重复对局；
- 拆分错误合并；
- 重新计算统计；
- 查看字段来源；
- 锁定已确认字段。

删除采用软删除并记录审计日志。

## 7.5 商店管理

管理员可：

- 查看远程同步结果；
- 新建手工商店快照；
- 从 JSON 导入；
- 编辑商品；
- 设置快照生效时间；
- 复制上一期快照；
- 停用商店模块；
- 删除错误快照。

手工快照优先级可高于远程快照，并明确标记来源。

## 7.6 客户端管理

管理员可为玩家生成一次性绑定码。

绑定码规则：

- 10 分钟有效；
- 只能使用一次；
- 只能绑定指定玩家；
- 使用后换取设备令牌；
- 后台只显示令牌后四位；
- 可单独撤销设备；
- 一个玩家默认最多 3 台设备。

---

## 8. 本地采集客户端

## 8.1 V1.0 客户端定位

客户端只作为补充数据源，不负责账号绑定，不提供公开查询，也不修改游戏。

首版采用 Windows Electron 客户端，支持：

- 输入管理员生成的一次性绑定码；
- 显示已绑定公开昵称；
- 本地保存加密设备令牌；
- 手工新建单局记录；
- 选择或拖入赛后截图；
- OCR 提取作为实验功能；
- 用户预览并确认字段；
- 上传对局；
- 离线队列；
- 上传失败自动重试；
- 查看最近上传状态；
- 解除本机绑定。

## 8.2 OCR 范围

OCR 不作为 V1.0 验收阻断项，但需预留模块。

计划提取：

- 最终名次；
- 击杀；
- 助攻；
- 击倒；
- 伤害；
- Rank 变化；
- 英雄；
- 地图或模式。

要求：

- OCR 结果必须经过用户确认；
- 原截图是否上传由配置决定，默认不上传；
- 支持 1920×1080 和 2560×1440；
- OCR 失败时可手工编辑；
- 不自动截取整个桌面；
- 不读取游戏内存；
- 不向网站上传无关窗口内容。

## 8.3 可选 Overwolf 适配器

代码中可以预留 `OverwolfCollectorAdapter`，但不得将其作为 V1.0 唯一可用路径。

在取得对应开发权限、测试渠道和分发条件后，可利用实时游戏事件补充：

- 模式；
- 地图；
- 击杀；
- 助攻；
- 伤害；
- 最终名次；
- 队伍信息；
- 对局开始和结束事件。

适配器必须与 Electron 手工上传使用相同的 Collector API。

---

## 9. 数据同步策略

### 9.1 定时任务

默认频率：

| 任务 | 默认频率 |
|---|---:|
| 地图轮换 | 每 5 分钟 |
| 商店 | 每 15 分钟 |
| 当前玩家资料与 Rank | 每 10 分钟 |
| 活跃玩家快速 Rank 轮询 | 每 4 分钟，可配置 |
| Predator 门槛 | 每 10 分钟 |
| 数据完整性重算 | 每小时 |
| 统计聚合 | 每小时 |
| 原始响应清理 | 每天 |
| 失败任务重试 | 指数退避 |

所有任务加入随机抖动，避免同一秒集中请求。

### 9.2 缓存

- 前端公共接口默认缓存 30 秒；
- 地图接口缓存 60 秒；
- 商店接口缓存 5 分钟；
- 玩家详情缓存 30 秒；
- 第三方失败时返回最近成功快照；
- 所有返回包含 `updatedAt`、`stale` 和 `sourceStatus`。

### 9.3 失败与降级

连续失败达到阈值后：

- Provider 进入熔断状态；
- 暂停主动请求一段时间；
- 使用缓存；
- 在数据状态页显示降级；
- 后台记录完整错误；
- 前台只显示可理解的错误信息。

---

## 10. 对局去重与合并

### 10.1 唯一标识

优先使用第三方外部 Match ID。

不存在外部 ID 时，生成指纹：

```text
playerId
+ startTime 的时间窗口
+ mode
+ map
+ legend
```

### 10.2 时间窗口

- 同一玩家；
- 开始时间差小于 10 分钟；
- 模式相同或兼容；
- 地图相同或一方缺失；

满足条件时进入候选合并，不直接永久合并。

### 10.3 字段合并

字段级优先级：

1. 已锁定管理员修正；
2. 已确认客户端值；
3. 人工值；
4. API 明确值；
5. 推断值；
6. 空值。

每次合并记录：

- 原值；
- 新值；
- 来源；
- 合并原因；
- 时间；
- 操作者或系统任务。

### 10.4 Rank 变化

优先顺序：

1. 客户端确认的赛后变化；
2. API 单局变化；
3. 同一对局前后的 Rank 快照差；
4. 无法确认则为空。

估算值必须标记 `estimated=true`，不得冒充精确值。

---

## 11. 数据模型

核心表：

### `admin_users`

- id
- username
- password_hash
- is_active
- last_login_at
- created_at
- updated_at

### `players`

- id
- public_name
- slug
- avatar_url
- bio
- platform
- is_active
- display_order
- show_matches
- show_online_status
- created_at
- updated_at
- deleted_at

### `player_accounts`

- id
- player_id
- provider
- ea_id
- ea_uid
- provider_player_id
- platform
- is_primary
- last_verified_at
- created_at
- updated_at

EA UID 和 Provider ID 不得出现在公共 DTO。

### `player_snapshots`

- id
- player_id
- provider
- level
- selected_legend
- is_online
- is_in_game
- raw_payload
- captured_at

### `rank_snapshots`

- id
- player_id
- rank_mode
- rank_name
- rank_division
- rank_score
- season
- split
- provider
- captured_at

索引：

- player_id + captured_at
- season + split

### `matches`

- id
- external_match_id
- fingerprint
- mode
- map_name
- started_at
- ended_at
- duration_seconds
- total_squads
- source
- completeness_score
- confirmed
- created_at
- updated_at
- deleted_at

### `match_player_stats`

- id
- match_id
- player_id
- legend
- placement
- kills
- assists
- knockdowns
- damage
- survival_seconds
- squad_kills
- rank_before
- rank_after
- rank_delta
- rank_delta_estimated
- weapons_json
- teammates_json
- field_sources_json
- created_at
- updated_at

### `map_rotation_snapshots`

- id
- provider
- mode
- current_map
- current_start_at
- current_end_at
- next_map
- rotation_json
- captured_at

### `shop_snapshots`

- id
- source
- starts_at
- ends_at
- is_active
- is_manual_override
- raw_payload
- created_at

### `shop_items`

- id
- shop_snapshot_id
- external_item_id
- name
- category
- legend_or_weapon
- rarity
- image_url
- price
- currency
- bundle_json
- starts_at
- ends_at
- sort_order

### `collector_devices`

- id
- player_id
- device_name
- token_hash
- token_last_four
- last_seen_at
- revoked_at
- created_at

### `collector_uploads`

- id
- collector_device_id
- idempotency_key
- payload
- status
- error_message
- created_at
- processed_at

### `provider_sync_logs`

- id
- provider
- capability
- request_id
- status
- http_status
- duration_ms
- error_code
- error_summary
- rate_limit_json
- created_at

### `audit_logs`

- id
- admin_user_id
- action
- entity_type
- entity_id
- before_json
- after_json
- ip
- created_at

---

## 12. 内部 API 设计

所有 API 使用 `/api/v1`，返回统一结构：

```json
{
  "data": {},
  "meta": {
    "requestId": "uuid",
    "updatedAt": "ISO-8601",
    "stale": false,
    "sourceStatus": "healthy"
  },
  "error": null
}
```

### 12.1 公共 API

```http
GET /api/v1/public/dashboard
GET /api/v1/public/players
GET /api/v1/public/players/:slug
GET /api/v1/public/players/:slug/rank-history
GET /api/v1/public/players/:slug/matches
GET /api/v1/public/matches
GET /api/v1/public/matches/:id
GET /api/v1/public/maps
GET /api/v1/public/shop
GET /api/v1/public/status
```

公共接口不得返回：

- EA UID；
- EA ID；
- Provider 玩家 ID；
- API Key；
- Collector Token；
- 原始第三方响应；
- 管理员信息。

### 12.2 管理 API

```http
POST   /api/v1/admin/auth/login
POST   /api/v1/admin/auth/logout
GET    /api/v1/admin/auth/me

GET    /api/v1/admin/players
POST   /api/v1/admin/players/search-account
POST   /api/v1/admin/players
GET    /api/v1/admin/players/:id
PATCH  /api/v1/admin/players/:id
DELETE /api/v1/admin/players/:id
POST   /api/v1/admin/players/:id/refresh

GET    /api/v1/admin/matches
POST   /api/v1/admin/matches
PATCH  /api/v1/admin/matches/:id
POST   /api/v1/admin/matches/:id/merge
POST   /api/v1/admin/matches/:id/split
DELETE /api/v1/admin/matches/:id

GET    /api/v1/admin/shop/snapshots
POST   /api/v1/admin/shop/snapshots
POST   /api/v1/admin/shop/import
PATCH  /api/v1/admin/shop/snapshots/:id
DELETE /api/v1/admin/shop/snapshots/:id

GET    /api/v1/admin/collectors
POST   /api/v1/admin/collectors/binding-code
DELETE /api/v1/admin/collectors/:id

GET    /api/v1/admin/sync/status
POST   /api/v1/admin/sync/run
GET    /api/v1/admin/audit-logs
```

### 12.3 Collector API

```http
POST /api/v1/collector/bind
POST /api/v1/collector/heartbeat
POST /api/v1/collector/matches
GET  /api/v1/collector/uploads/:id
POST /api/v1/collector/token/rotate
```

上传要求：

- Bearer 设备令牌；
- `Idempotency-Key`；
- 请求签名或 nonce；
- 上传体积限制；
- 严格 DTO 校验；
- 只允许绑定玩家；
- 重复上传返回原处理结果。

### 12.4 OpenAPI

NestJS 必须生成 OpenAPI 3 文档。

生产环境：

- 公共 API 文档可关闭；
- 管理 API 文档仅管理员可访问；
- `packages/contracts` 生成前端和客户端类型。

---

## 13. 技术架构

### 13.1 仓库结构

```text
apex-friends-tracker/
├─ apps/
│  ├─ web/                 # Nuxt 4
│  ├─ api/                 # NestJS
│  └─ collector/           # Electron + Vue 3
├─ packages/
│  ├─ contracts/           # Zod DTO、OpenAPI 类型
│  ├─ provider-core/       # Provider 接口、标准 DTO
│  ├─ provider-als/        # Apex Legends Status 适配器
│  ├─ provider-tracker/    # Tracker Network 适配器
│  ├─ shared/
│  ├─ config/
│  └─ ui/
├─ prisma/
├─ docker/
├─ docs/
├─ scripts/
├─ .env.example
├─ docker-compose.yml
├─ AGENTS.md
└─ README.md
```

### 13.2 技术选型

- Monorepo：pnpm workspace；
- 前端：Nuxt 4、Vue 3、TypeScript；
- UI：Tailwind CSS 或 Nuxt UI；
- 图表：ECharts；
- 后端：NestJS；
- ORM：Prisma；
- 数据库：PostgreSQL；
- 缓存和队列：Redis + BullMQ；
- 客户端：Electron + Vue 3；
- DTO：Zod；
- API 文档：OpenAPI；
- 测试：Vitest、Jest、Supertest、Playwright；
- 反向代理与 HTTPS：Caddy；
- 部署：Docker Compose；
- 日志：Pino JSON 日志；
- 错误跟踪：预留 Sentry，默认可关闭。

### 13.3 架构风格

采用模块化单体，不拆微服务。

NestJS 模块：

```text
AuthModule
PlayersModule
RanksModule
MatchesModule
MapsModule
ShopModule
CollectorsModule
ProvidersModule
SyncModule
StatsModule
StatusModule
AuditModule
HealthModule
```

第三方 Provider 只能被 `ProvidersModule` 调用。

---

## 14. 安全与隐私

- 第三方 API Key 只保存在服务端环境变量或加密 Secret 中；
- 不将 Key 注入前端构建；
- 不在 URL 查询参数中暴露内部密钥；
- 管理员密码 Argon2id 哈希；
- 管理 Cookie 使用 HttpOnly、Secure、SameSite；
- 管理接口 CSRF 防护；
- 登录、刷新和上传接口限流；
- Collector Token 只保存哈希；
- 所有写操作记录审计日志；
- 日志自动脱敏 EA UID、Token、Cookie 和 API Key；
- 公共页面不显示 EA UID；
- 原截图默认只在本地处理；
- 如上传截图，必须进行文件类型、大小和恶意内容检查；
- 不读取游戏内存、不注入进程、不绕过反作弊；
- 页脚声明网站非 EA、Respawn 官方产品；
- 对游戏图片、图标和商标仅作非商业信息展示，并保留来源说明。

---

## 15. 非功能需求

### 15.1 性能

在 20 名玩家、10 万条对局记录范围内：

- 首页 API P95 小于 500 ms，不含首次第三方同步；
- 缓存命中时页面首屏 API P95 小于 300 ms；
- 玩家对局分页查询 P95 小于 500 ms；
- 首页 Lighthouse Performance 目标不低于 85；
- 图片懒加载；
- 图表按需加载；
- 第三方请求不阻塞公共页面响应。

### 15.2 可用性

- 第三方服务宕机时网站仍可读取缓存；
- 数据库每日自动备份；
- 支持一条命令恢复备份；
- `/health/live` 与 `/health/ready`；
- 容器自动重启；
- 所有定时任务幂等；
- 部署升级支持数据库迁移。

### 15.3 可维护性

- 禁止页面直接解析第三方响应；
- Provider 必须有契约测试；
- 所有环境变量进入 `.env.example`；
- 所有接口具有 DTO 和错误码；
- 所有数据库迁移提交到仓库；
- 核心模块覆盖单元测试；
- 复杂合并逻辑必须有独立测试用例；
- README 必须包含本地运行、生产部署和故障排查。

### 15.4 可观测性

- 每个请求有 requestId；
- 定时任务有 jobId；
- Provider 日志记录耗时、状态和错误类别；
- 后台可查看最近同步；
- 不在日志中保存完整敏感响应；
- 支持导出诊断包，自动脱敏。

---

## 16. 错误码

示例：

```text
AUTH_INVALID_CREDENTIALS
AUTH_RATE_LIMITED
PLAYER_NOT_FOUND
PLAYER_ALREADY_BOUND
PLAYER_PROVIDER_AMBIGUOUS
PROVIDER_UNAVAILABLE
PROVIDER_RATE_LIMITED
PROVIDER_RESPONSE_INVALID
DATA_STALE
MATCH_DUPLICATE
MATCH_MERGE_CONFLICT
COLLECTOR_CODE_EXPIRED
COLLECTOR_DEVICE_REVOKED
COLLECTOR_UPLOAD_INVALID
SHOP_SOURCE_UNAVAILABLE
```

前端显示中文说明，后台日志保留技术细节。

---

## 17. 统计口径

- “今日变化”按用户显示时区的自然日计算；
- “7 天变化”为当前最新 Rank 分数减去 7 天前最近有效快照；
- 若起始快照不存在，显示“数据不足”；
- 场均指标只统计字段完整的对局；
- 胜率仅统计存在最终名次的数据；
- Rank 净变化只统计可确认 Rank 变化的数据；
- 对局数量同时显示“总记录数”和“完整记录数”；
- 不以不完整数据计算 KD；
- 默认使用场均击杀、场均伤害、前 5 率和 Rank 净变化。

---

## 18. 前端视觉规范

风格方向：

- 深色；
- 简洁；
- 偏电竞数据面板；
- 避免复杂动画；
- 不直接复制 Apex 官方 UI；
- 红、灰、黑作为视觉参考，但颜色写入设计 Token；
- 地图和商店图像作为内容，不作为文字可读性的唯一载体。

组件：

- RankBadge；
- PlayerCard；
- MatchRow；
- MapRotationCard；
- ShopItemCard；
- DataFreshnessBadge；
- SourceBadge；
- CompletenessBadge；
- EmptyState；
- ErrorState；
- Skeleton。

状态颜色必须同时配合图标或文字，不能只依赖颜色表达。

---

## 19. 开发阶段

### 阶段 0：外部接口验证

Codex 必须先完成 Provider Spike，不直接开始完整页面。

产物：

- `docs/provider-spike.md`；
- 可运行的接口探测脚本；
- 真实响应的脱敏 Fixture；
- 字段映射表；
- 限流记录；
- 商店接口是否可用的结论；
- 对局接口是否可申请和可用的结论；
- 每个功能的主数据源与降级源。

判定：

- 玩家和 Rank 接口不可用：阻断后续核心开发；
- 地图不可用：允许使用 Fixture 继续开发；
- 商店不可用：启用管理员手工快照；
- 对局 API 不可用：启用客户端和人工补录路线。

### 阶段 1：工程骨架与基础设施

- Monorepo；
- Nuxt；
- NestJS；
- Prisma；
- PostgreSQL；
- Redis；
- Caddy；
- Docker Compose；
- 配置校验；
- 日志；
- Health；
- CI；
- Seed；
- Fixture Provider。

验收：无真实 API Key 也可使用 Fixture 启动完整网站。

### 阶段 2：管理员与玩家绑定

- 管理员登录；
- 玩家 CRUD；
- 账号搜索；
- UID 确认；
- 首次同步；
- 玩家列表；
- 玩家详情基础信息；
- 审计日志。

### 阶段 3：Rank 与地图

- Rank 快照；
- 定时同步；
- Rank 排名；
- Rank 趋势；
- 地图轮换；
- 倒计时；
- 数据过期状态；
- Provider 熔断和缓存。

### 阶段 4：对局系统

- 对局模型；
- API 对局导入；
- 人工补录；
- 去重；
- 字段级合并；
- 对局列表；
- 对局详情；
- 聚合统计；
- Rank 变化推断。

### 阶段 5：商店

- ShopProvider；
- 商店快照；
- 商品页；
- 管理员手工快照；
- JSON 导入；
- 过期提示；
- 图片代理缓存。

### 阶段 6：本地客户端

- Electron；
- 一次性绑定码；
- 设备令牌；
- 手工单局；
- 截图选择；
- OCR 模块接口；
- 预览确认；
- 离线上传；
- 幂等重试；
- 设备撤销。

### 阶段 7：测试与生产部署

- 单元测试；
- Provider 契约测试；
- API 集成测试；
- Playwright E2E；
- 安全检查；
- 数据库备份；
- Caddy HTTPS；
- 生产 Compose；
- 部署文档；
- 回滚文档；
- 发布检查表。

---

## 20. 验收标准

### 20.1 公共网站

- 首页可显示地图、Rank 榜、最近对局和商店；
- 所有启用玩家公开显示；
- 前台不存在账号绑定入口；
- 前台任何响应不包含 EA UID；
- 玩家页可查看 Rank 趋势和对局；
- 对局页可查看来源和完整性；
- 手机端无横向溢出；
- 第三方接口失败时仍显示缓存和更新时间。

### 20.2 管理后台

- 未登录无法访问；
- 管理员可绑定 PC 玩家；
- 同一 UID 不能重复绑定；
- 可停用玩家且不删除历史数据；
- 可触发刷新并查看结果；
- 可补录和修正对局；
- 可手工维护商店；
- 可生成和撤销客户端绑定；
- 所有写操作有审计日志。

### 20.3 数据系统

- Provider 原始数据与标准化数据分离；
- Provider 字段变化不会直接破坏前端；
- 对局重复上传不会产生重复记录；
- 多来源字段可合并；
- Rank 估算变化明确标记；
- 统计不使用缺失字段作为零值；
- 所有时间以 UTC 存储。

### 20.4 客户端

- 只能上传绑定玩家；
- 撤销设备后上传失败；
- 离线记录恢复网络后可重试；
- 同一幂等键不重复创建对局；
- OCR 结果必须确认；
- 不读取游戏内存；
- 不上传未确认的全屏截图。

### 20.5 部署

生产服务器执行：

```bash
cp .env.example .env
docker compose up -d --build
```

可启动：

- Web；
- API；
- PostgreSQL；
- Redis；
- Caddy；
- Worker。

HTTPS 自动配置，数据库迁移可执行，健康检查正常。

---

## 21. 测试要求

### 单元测试

必须覆盖：

- Rank 历史计算；
- 今日和 7 天变化；
- 对局指纹；
- 去重候选；
- 字段级来源优先级；
- 完整性分数；
- 数据过期判断；
- 公共 DTO 脱敏；
- Collector 权限；
- 商店手工覆盖逻辑。

### 集成测试

- Fixture Provider 同步；
- Provider 超时；
- Provider 限流；
- Provider 返回异常字段；
- 玩家首次绑定；
- 重复 UID；
- Collector 重复上传；
- 对局合并；
- 商店远程失败后使用手工快照。

### E2E

- 访客浏览首页；
- 打开玩家详情；
- 筛选对局；
- 管理员登录；
- 添加玩家；
- 刷新数据；
- 补录对局；
- 创建客户端绑定码；
- 创建手工商店快照；
- 登出。

---

## 22. Codex 执行约束

Codex 必须：

1. 先阅读本 PRD并生成 `docs/implementation-plan.md`；
2. 先做阶段 0 Provider Spike；
3. 不假设第三方接口一定可用；
4. 不编造 API 响应；
5. 使用真实脱敏 Fixture；
6. 每完成一个阶段运行 lint、typecheck、test 和 build；
7. 每阶段单独提交 Git Commit；
8. 不直接推送主分支；
9. 使用功能分支；
10. 不提交 `.env`、API Key、Cookie 和真实玩家 UID；
11. 不删除失败测试来使 CI 通过；
12. 不把 Provider 响应类型写进页面组件；
13. 不在前端调用第三方 API；
14. 不使用爬虫作为商店唯一来源；
15. 不通过内存读取或注入获取游戏数据；
16. 对无法自动实现的外部权限依赖写入 `docs/external-blockers.md`；
17. 遇到外部接口不可用时完成降级功能，不让项目整体停摆；
18. 最终提供部署、备份、恢复和回滚文档。

---

## 23. 最终交付物

```text
README.md
AGENTS.md
docs/
├─ prd.md
├─ provider-spike.md
├─ provider-field-mapping.md
├─ implementation-plan.md
├─ architecture.md
├─ api.md
├─ deployment.md
├─ backup-and-restore.md
├─ operations.md
├─ external-blockers.md
└─ acceptance-report.md
```

同时交付：

- 完整源代码；
- 数据库 Schema 和迁移；
- Fixture 数据；
- OpenAPI；
- Docker Compose；
- Caddy 配置；
- CI 配置；
- 管理员创建脚本；
- 数据备份脚本；
- 客户端安装包构建脚本；
- 测试报告；
- 验收报告。

---

## 24. 后续扩展接口

后续功能必须以独立模块接入：

- Apex 服务器状态；
- Predator 榜单；
- ALGS 赛程、战队与选手；
- 英雄选择率；
- 武器数据；
- 赛季与活动倒计时；
- 新闻；
- 好友组战绩统计；
- Discord Bot；
- 微信小程序；
- 多组玩家；
- 公开分享卡；
- 通知和地图轮换提醒。

V1.0 不实现这些功能，但数据库、路由和 Provider 设计不得阻止后续扩展。

---

## 25. 关键风险

### 风险 1：不存在稳定官方公开玩家 API

应对：

- Provider Adapter；
- 缓存；
- Fixture；
- 多数据源；
- 数据状态；
- 不对外承诺实时性。

### 风险 2：对局接口受限

应对：

- API 会话；
- 本地客户端；
- 人工补录；
- 字段级合并；
- 完整性标记。

### 风险 3：商店接口变动

应对：

- ShopProvider；
- 管理员手工快照；
- JSON 导入；
- 最近成功数据；
- 模块可停用。

### 风险 4：客户端自动采集受平台限制

应对：

- 首版手工和截图确认；
- OCR 可关闭；
- Overwolf 仅作为可选适配器；
- 不依赖内存读取和进程注入。

### 风险 5：昵称变化或重名

应对：

- UID 为主键；
- EA ID 仅用于首次搜索；
- 管理员确认候选账号；
- 公开昵称与游戏昵称分离。

---

## 26. 完成定义

只有同时满足以下条件，项目才能标记 V1.0 完成：

- 真实 Provider 至少完成玩家 Rank 与地图接入；
- 商店至少有一种可工作的来源；
- 对局至少支持 API 导入或客户端/后台补录；
- 前台不存在账号绑定和敏感 ID；
- 管理后台可完整管理玩家；
- 数据缓存、失败降级和状态提示可用；
- Docker Compose 可在新服务器一次部署成功；
- 测试、部署、备份和恢复文档完整；
- `acceptance-report.md` 对照本 PRD逐项给出通过、失败或外部阻断结论。
