# Apex Friends Tracker V1.0 — Provider Spike（阶段 0）

- 版本：V1.0
- 调研日期：2026-08-05
- 作者：provider-researcher 子代理
- 调研范围：PC Steam / EA App 玩家资料与 Rank、EA ID 搜索、UID、地图轮换、商店、对局、Predator 门槛
- 证据等级：`VERIFIED`（本机真实探测）/ `DOCUMENTED`（官方文档或官方仓库）/ `INFERRED`（可信推断）/ `UNKNOWN`（未验证，禁止编造）

> 探测环境：Windows 11 + Git Bash，Clash 代理 http://127.0.0.1:7897（HTTP_PROXY/HTTPS_PROXY 已全局设置）。
> 本文件是阶段 0 结论；全部真实探测响应的脱敏副本在 `fixtures/providers/`，可复跑脚本在 `scripts/provider-probe/`。

---

## 1. 结论摘要（TL;DR）

| 候选 | 可用能力 | 关键限制 | 是否适合作 V1.0 主数据源 |
|---|---|---|---|
| **Apex Legends Status API**（api.mozambiquehe.re / api.apexlegendsstatus.com） | 玩家+Rank+UID+在线状态（/bridge）、地图（/maprotation）、Predator（/predator）、服务器、新闻、对局（/games 需白名单） | **全部端点都需 API Key**（探测确认）；对局 /games 与 legacy 对局「新用户不可用」；商店端点已停用（探测确认）；错误码不一致（403/404/200 带错误体） | 是（玩家+Rank、地图的**主数据源**，需免费 Key） |
| **Tracker Network**（public-api.tracker.gg） | 玩家资料+Rank（profile） | Key **且**必须 Discord 白名单（rodex 人工审批）；Apex 仍受支持（官方 FAQ）；限流与 match history 字段未公开验证；无地图/商店/Predator | 备选（玩家+Rank 的**降级源**，审批成本高） |
| **JumpMaster / SD.Stryder API**（api.jumpmaster.xyz） | **Predator 门槛（公开免费）**、当前赛季、赛季信息 | 无地图、无商店、无对局；/user/Stats 需 Key；/misc/predList 端点疑似损坏；赛季 Info 与 Current 编号不一致 | 是（Predator 门槛的**主数据源**，无需 Key） |
| **官方 EA / Respawn** | 无公开玩家数据 API | 官方从未提供公开战绩 API；status.ea.com 不可达；游戏内私有端点属禁区（PRD §1.3） | 否 |

**判定（对应 PRD §19 阶段 0 决策规则）：**

- **玩家 + Rank**：真实接口存在但需 Key。申请免费 Key 前用 Fixture + Mock 继续开发，**不宣称真实战绩功能完成**；拿到 Key 后 ALS /bridge 作为主源，TRN 作为备源。
- **地图**：ALS /maprotation 需 Key；无 Key 期间用 Fixture 开发并保留手工配置入口。
- **商店**：**没有任何可用远程接口**（ALS /store 已停用、TRN/JumpMaster 无商店）→ 管理员手工快照为 V1.0 主路径。
- **对局**：ALS /games 新用户不可用；TRN 未验证 → 启用后台人工补录 + Electron 手工记录 + Rank 快照差值推断。
- **Predator 门槛**：JumpMaster 公开可用 → 可直接真实接入。

---

## 2. 候选 Provider 明细

### 2.1 Apex Legends Status API（ALS）— 主数据源候选

| 项目 | 内容 | 证据 |
|---|---|---|
| 官方文档 | https://apexlegendsapi.com（JS 门户，Cloudflare Turnstile 保护，curl 无法抓全量正文）；官方仓库 https://github.com/HugoDerave/ApexLegendsAPI（README_old.md 含 /bridge 结构） | VERIFIED（仓库可访问） |
| 服务域名 | https://api.mozambiquehe.re 与 https://api.apexlegendsstatus.com 返回同一服务（同一 Cloudflare、同一错误文案） | VERIFIED |
| 申请方式 | 免费 Key：`https://api.mozambiquehe.re/getkey` 表单（需项目 URL + 描述）→ 现已 302 到 apexlegendsapi.com 提交 | VERIFIED（302） |
| 是否需要审核 | 表单人工审核；错误资料可能导致 Key 被停用（README 声明）；部分能力（/games、/leaderboard、legacy history）需额外白名单 | DOCUMENTED |
| 免费额度 | 未明确区分免费/付费额度；文档未给出 Patreon 分级价格（Patreon 页需登录才见分级） | DOCUMENTED / UNKNOWN |
| 限流 | 文档默认「5 requests/seconds / 5 queries/second across all APIs」，当前速率见 `X-Current-Rate` 响应头；未注册玩家有更严格限制；滥用会被封 | DOCUMENTED（数字未实测，需 Key 验证头） |
| PC Steam/EA 支持 | 支持。/bridge 按名字查询使用 Origin 名（即使 Steam 玩家）；按 UID 查询推荐用于重复查询；Switch 仅支持 UID | DOCUMENTED |
| 数据更新时间 | /bridge 反映「banner 展示数据」（Respawn 限制导致）；/leaderboard 每 6 小时刷新 | DOCUMENTED |
| 商业/公开站点使用限制 | 无公开禁止条款（未见商业化禁令）；/servers 端点要求署名「Data provided by Apex Legends Status」或可点击链接 | DOCUMENTED |
| 署名要求 | /servers 必须署名；其余未见强制署名 | DOCUMENTED |
| 稳定性/维护 | Cloudflare 前置，2026-08-05 全部探测可达；服务长期存在（2019 起） | VERIFIED |
| 缓存/保存 | 未声明禁止缓存；本项目默认原始响应保留 90 天属合理合规（无条款反对），仍需在申请 Key 时留意回复中是否有额外限制 | UNKNOWN |
| 错误码/超时 | **不一致**：缺 Key 多数 403，无效 Key 部分 404（maprotation/nametouid），/bridge 缺 Key 与无效 Key 都返回 **HTTP 200 + 错误文本体**；/store 返回 200 + `{"Error":...}`。必须解析响应体，不能只看状态码 | VERIFIED |
| 是否需要 Key | **所有端点都需要**（/maprotation、/predator、/bridge、/nametouid、/origin、/servers、/news、/games） | VERIFIED |

**端点清单（2026-08-05 实测）：**

| 端点 | 用途 | 无 Key 实测 | 备注 | 证据 |
|---|---|---|---|---|
| `/bridge` | 玩家统计（按名/按 UID） | HTTP 200 + 错误体（缺失/无效 Key 均 200） | 唯一返回实时在线状态+最近英雄的端点；v1 结构见 fixture | VERIFIED（端点）/ DOCUMENTED（结构） |
| `/maprotation` | 地图轮换（v1 BR 公共 / v2 全模式） | HTTP 403 | 需 Key | VERIFIED |
| `/predator` | Predator 门槛+各平台 Masters 数 | HTTP 403 | 需 Key | VERIFIED |
| `/nametouid` | 名字→UID（PC/PS4/X1） | HTTP 403；无效 Key 404 | 需 Key | VERIFIED |
| `/origin` | 名字→UID（PC/Origin 专属） | HTTP 403 | 需 Key | VERIFIED |
| `/servers` | EA 服务器状态 | HTTP 403 | 需 Key + 署名 | VERIFIED |
| `/news` | 新闻（lang 参数） | HTTP 403 | 需 Key | VERIFIED |
| `/games` | **新对局历史** | — | **需白名单，「当前对新用户不可用」**；每个被追踪玩家每 4 分钟需一次 /bridge；严格限制每小时 5 个唯一玩家；参数 uid/mode/start/end/limit | DOCUMENTED |
| `/bridge?history=1` | legacy 对局历史 | — | **「当前对新用户不可用」**（action=info/get/delete/add） | DOCUMENTED |
| `/leaderboard` | 全服榜 | — | **「当前对新用户不可用」** | DOCUMENTED |
| `/store` | 商店 | HTTP 200 + `{"Error":"This endpoint is no longer available at this time."}` | **已停用** | VERIFIED |

### 2.2 Tracker Network（TRN）— 玩家/Rank 备选

| 项目 | 内容 | 证据 |
|---|---|---|
| 官方文档 | https://tracker.gg/developers/docs/getting-started（Cloudflare challenge，无法直接抓取）；官方 FAQ：https://trackernetwork.freshdesk.com/support/articles/19000152565 | VERIFIED（FAQ 可读）/ UNKNOWN（正文细节） |
| 服务域名 | `https://public-api.tracker.gg/v2/apex/standard/profile/{platform}/{identifier}`，平台值 origin/xbl/psn/steam | VERIFIED（401 响应证明端点存活） |
| 申请方式 | 网站申请 Key → **必须再在 Tracker Network Discord 私信 rodex 人工白名单**（附 app 链接与说明） | DOCUMENTED（官方 FAQ） |
| 是否需要审核 | 是，人工审批；「请求量不够高」也是拒绝理由之一 | DOCUMENTED（官方 FAQ） |
| 免费额度/付费 | FAQ 未提价格；「免费」未明确 | UNKNOWN |
| 限流 | FAQ 无数字；历史公开文档曾为免费层约 2 req/s（未在当前文档验证） | UNKNOWN（历史 INFERRED） |
| PC Steam/EA | 支持（origin + steam 平台值） | DOCUMENTED / INFERRED |
| 对局 | profile 响应历史包含「最近对局」摘要段；**当前结构未验证**（需 Key） | UNKNOWN |
| 商业/缓存/署名 | FAQ 未提缓存/商业/署名；明确禁止爬站（会封禁+法律手段） | DOCUMENTED（爬站）/ UNKNOWN（缓存/商业） |
| 是否需要 Key | 必须（无 Key / 无效 Key 均 HTTP 401，头为 `TRN-Api-Key`） | VERIFIED |

### 2.3 JumpMaster / SD.Stryder API — Predator 门槛主源

| 项目 | 内容 | 证据 |
|---|---|---|
| 官方文档 | https://api.jumpmaster.xyz（单页极简，仅导航）；旧 docs.jumpmaster.xyz 已不可达（HTTP 000） | VERIFIED |
| 申请方式 | /user/Stats 需 Key；Key 获取页面未公开（首页无申请说明） | UNKNOWN |
| 是否需要审核 | /user/Stats 需 Key；Predator 门槛/赛季端点**公开免费** | VERIFIED |
| 限流 | 无公开数字 | UNKNOWN |
| PC Steam/EA | Predator 门槛按 PC/Playstation/Xbox/Switch 返回（不区分 Steam/EA） | VERIFIED |
| 数据更新时间 | predThreshold 带 `timestamp`（epoch） | VERIFIED |
| 稳定性 | 首页 200 存活；/misc/predList 损坏；/seasons/Info 与 /seasons/Current 编号不一致（见 2.3.1） | VERIFIED |
| 是否需要 Key | predThreshold / seasons/Current / seasons/Info **不需要**；/user/Stats 需要 | VERIFIED |

**端点实测：**

| 端点 | 结果 | 证据 |
|---|---|---|
| `/misc/predThreshold` | HTTP 200，`{"PC":{"value":16000,"count":0},...,"timestamp":...}` | VERIFIED（fixture） |
| `/seasons/Current` | HTTP 200，`{"info":{"ID":30,"Name":"Marked","Split":1},"dates":{...}}` | VERIFIED（fixture） |
| `/seasons/Info?season=30` | HTTP 200，`{"info":{"ID":30,"Name":"Overclocked",...},"dates":{"Start":...}}` | VERIFIED（fixture） |
| `/misc/predList?platform=PC&gametype=br/arenas/BR` | HTTP 200，恒定 `{"error":"Invalid gametype..."}` → 疑似损坏 | VERIFIED |
| `/user/Stats` | HTTP 404（服务器状态码）+ `{"code":1,"error":"Player, Platform, or API Key not specified."}` | VERIFIED（fixture） |
| 地图轮换相关路径（map/current、maps、maprotation、rotation、misc/maprotation） | 全部 404 → 无地图轮换能力 | VERIFIED |

#### 2.3.1 JumpMaster 数据质量警告
`/seasons/Current` 报「Season 30 = Marked，开始 2026-08-05」，而 `/seasons/Info?season=30` 报「Overclocked，开始约 2026-05」——两者编号错位且 Info 滞后。**不要依赖 Info 的 ID 判断当前赛季**；以 `/seasons/Current` 为准。`predThreshold` 在赛季第一天捕获时 `count=0`，可能是 Pred 名单尚未填充；字段存在性已验证，数值需在赛季进行中复核。

### 2.4 官方 EA / Respawn（不可用原因）

| 项目 | 内容 | 证据 |
|---|---|---|
| 玩家资料 API | 官方**从未提供**公开玩家战绩/Rank API | DOCUMENTED / UNKNOWN |
| 服务器状态 | https://status.ea.com 不可达（HTTP 000）；`https://www.ea.com/status/api/game/status` 404；`https://ea.com/status` 301 | VERIFIED |
| 游戏官网 | playapex.com / ea.com/games/apex-legends 为营销页（301 重定向），无数据端点 | VERIFIED |
| 私有数据通道 | 游戏客户端内私有端点读取/抓包属禁区（PRD §1.3 明确禁止） | PRD 约束 |

**结论**：官方来源不可用是结构性事实（无公开 API 承诺），不是暂时故障；本项目的第三方数据依赖 ALS/TRN 这类非官方聚合服务。

---

## 3. 能力矩阵

按 PRD §3 与 provider-spike-checklist §2。结论取值：`可用` / `受限` / `需申请` / `不可用` / `未验证`。

| 能力 | 结论 | 证据 |
|---|---|---|
| 根据 EA ID 搜索玩家 | **需申请**（ALS /bridge by-name、/nametouid、/origin；TRN profile by-name） | VERIFIED（端点存活）+ DOCUMENTED（能力） |
| 返回稳定 UID | **需申请**（ALS /bridge `global.uid`；TRN `platformInfo.platformUserId`） | DOCUMENTED |
| 玩家当前段位 | **需申请**（ALS `global.rank.rankName`；TRN rank 段） | DOCUMENTED |
| 当前 RP | **需申请**（ALS `global.rank.rankScore`；TRN rankRating） | DOCUMENTED |
| Rank 分段 | **需申请**（ALS `global.rank.rankDiv`；TRN division） | DOCUMENTED |
| 最近使用英雄 | **需申请**（ALS `realtime.selectedLegend` —— 该字段仅 ALS 提供） | DOCUMENTED |
| 在线状态 | **需申请**（ALS `realtime.isOnline`/`isInGame`/`lobbyState` —— 唯一稳定来源；TRN 无在线状态） | DOCUMENTED |
| 地图当前轮换 | **需申请**（ALS /maprotation）→ 无 Key 用 Fixture | VERIFIED（需 Key）+ 文档化结构 |
| 地图下一轮换 | **需申请**（ALS /maprotation `next`） | DOCUMENTED |
| 未来时间线 | **受限**（ALS 仅返回 current+next+剩余秒；超过 2 段的时间线无公开来源） | INFERRED |
| 商店商品 | **不可用（远程）**（ALS /store 已停用；TRN/JumpMaster 无商店）→ 管理员手工快照 | VERIFIED |
| 商品图片 | **不可用（远程）** | VERIFIED / UNKNOWN |
| 商品结束时间 | **不可用（远程）** | VERIFIED / UNKNOWN |
| 对局列表 | **受限**（ALS /games 新用户不可用；TRN profile 内嵌对局未验证）→ CLIENT + MANUAL | DOCUMENTED / UNKNOWN |
| 单局击杀/助攻/伤害 | **受限**（同上）→ CLIENT + 人工 | DOCUMENTED / UNKNOWN |
| 单局名次 | **受限**（同上） | DOCUMENTED / UNKNOWN |
| 单局 Rank 变化 | **受限**（无 API 直接字段 → 快照差值推断 + CLIENT 确认，标 `estimated`） | INFERRED |
| 队友信息 | **不可用 / 未验证**（无 Provider 文档支持该字段） | UNKNOWN |
| Predator 门槛 | **可用（公开）**：JumpMaster /misc/predThreshold；备选 ALS /predator（需 Key） | VERIFIED |

---

## 4. 每功能主数据源与降级源

| 功能 | 主数据源 | 降级/兜底源 | 无 Key 时的路径 |
|---|---|---|---|
| 玩家绑定搜索（EA ID→候选） | ALS /bridge by-name + /nametouid | TRN profile by-name | 手工录入 UID（后台直填） |
| 玩家资料+Rank+UID | ALS /bridge | TRN profile | Fixture + 快照（管理员更新） |
| 在线状态+最近英雄 | ALS /bridge `realtime` | —（仅 ALS 有） | 不展示（模块隐藏） |
| 地图轮换 | ALS /maprotation（v2 全模式） | Fixture | Fixture + 手工配置 |
| 商店 | 管理员手工快照（无远程可用） | JSON 导入 | 管理员手工快照 |
| 对局 | CLIENT（Electron 上传）+ MANUAL（后台补录） | ALS /games（若未来获白名单） | CLIENT + MANUAL |
| Rank 变化 | CLIENT 确认 > API 单局变化（未验证） > 快照差值（estimated） | — | 快照差值 + 人工 |
| Predator 门槛 | JumpMaster /misc/predThreshold（公开） | ALS /predator（需 Key） | JumpMaster（无需 Key） |

---

## 5. 验收结论

- 探测脚本：`scripts/provider-probe/probe-als-public.sh`、`probe-als-keyed.sh`、`probe-jumpmaster.sh`、`probe-tracker.sh`（可运行，已实测前两个）。
- 脱敏 Fixture：`fixtures/providers/als/*`、`fixtures/providers/jumpmaster/*`、`fixtures/providers/tracker/*`。
- 契约测试注意：ALS 错误体既有文本又有 JSON、状态码混乱，Provider 适配器必须按「体内容」判定错误，不能依赖 status code。
- 所有「需申请」能力均未编造真实响应；`maprotation.unverified-schema.json` 与 `bridge-v1.documented-example.json` 明确标注为构造样例，生产前须用真实 Key 替换。
