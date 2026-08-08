# Apex Friends Tracker V1.0 — Provider 字段映射表

- 版本：V1.0
- 日期：2026-08-05
- 目的：把第三方原始字段映射到系统标准 DTO（PRD §11 数据模型与 §3 Provider Adapter）。
- 约定：`系统字段` 为标准化 DTO 字段；`原始路径` 为 Provider 响应内路径（用 `.` 表示层级）；`证据` 标注来源可靠性。
- 原始响应一律保存在 `raw_payload`（快照表）中，映射只发生一次且契约化（Provider 契约测试）。

> 警告：ALS `/bridge` 结构取自官方仓库 README_old.md（v1 时代文档示例），字段名需在拿到 Key 后以真实响应复核；TRN profile 结构未验证（需 Key+白名单），下表仅列出其**历史公开结构**并全部标记 `UNKNOWN/待验证`。

---

## 1. 玩家与 Rank（ALS `/bridge`，主源）

| 系统标准字段 | ALS 原始路径 | 类型 | 证据 | 备注 |
|---|---|---|---|---|
| `ea_uid` / `provider_player_id` | `global.uid` | string | DOCUMENTED | UID 是后续同步主键 |
| `ea_id`（显示名） | `global.name` | string | DOCUMENTED | 仅首次搜索用，昵称变化不覆盖 UID |
| `platform` | `global.platform` | string（"PC" 等） | DOCUMENTED | 需映射为系统枚举 `PC_STEAM`/`PC_EA`，ALS 不区分 Steam/EA |
| `level` | `global.level` | int | DOCUMENTED | player_snapshots.level |
| `rank_score` | `global.rank.rankScore` | int | DOCUMENTED | rank_snapshots.rank_score |
| `rank_name` | `global.rank.rankName` | string | DOCUMENTED | 如 "Bronze"→ 需枚举化 |
| `rank_division` | `global.rank.rankDiv` | int | DOCUMENTED | 分段数字 |
| `rank_ladder_pos` | `global.rank.ladderPos` | int | DOCUMENTED（字段存在） | Pred 名次，值可能为 0/空 |
| `selected_legend` | `realtime.selectedLegend` | string | DOCUMENTED | 最近使用英雄 |
| `is_online` | `realtime.isOnline` | bool | DOCUMENTED | 在线状态（show_online_status 开关） |
| `is_in_game` | `realtime.isInGame` | bool | DOCUMENTED | 是否在对局 |
| `lobby_state` | `realtime.lobbyState` | string("open"/"invite") | DOCUMENTED | 组队状态（不展示给前台） |
| `can_join` / `party_full` | `realtime.canJoin` / `realtime.partyFull` | bool | DOCUMENTED | 组队辅助，V1.0 不展示 |
| `total_kills` / `total_kd` | `total.kills` / `total.kd` | int / float | DOCUMENTED | `kd` 未找到 kills+games_played 时为 -1，勿作 0 |
| 赛季内英雄数据 | `legends.all.<Legend>.*` | object | DOCUMENTED | 历史英雄统计（kills/damage/games_played 等） |
| `battlepass.level` | `global.battlepass.level` | int | DOCUMENTED | 通行证等级（可选展示） |

### 1.1 玩家绑定流程映射（PRD §7.2）
1. 管理员输入 EA ID → ALS `/bridge?player=<name>&platform=PC`（或 `/nametouid`）→ 取 `global.uid` 与 `global.name`。
2. 候选确认 → 保存 `player_accounts{provider:als, ea_uid:uid, provider_player_id:uid, platform}`。
3. 后续同步固定用 `/bridge?uid=<uid>`（文档推荐按 UID 重复查询）。

---

## 2. 玩家与 Rank（TRN profile，备源）

| 系统标准字段 | TRN 原始路径 | 证据 | 备注 |
|---|---|---|---|
| `provider_player_id` | `data.platformInfo.platformUserId` | UNKNOWN（历史结构） | 需 Key 验证 |
| `ea_id`（显示名） | `data.platformInfo.platformUserHandle` | UNKNOWN | |
| `platform` | `data.platformInfo.platformSlug`（origin/steam/xbl/psn） | UNKNOWN | 映射为系统枚举 |
| `rank_score` | `data.segments[type="overview"].stats[displayName="Ranked Score" or "RankedRating"].value` | UNKNOWN | 字段名需验证 |
| `rank_name` | 同段 `stats[displayName="Tier"]` 等 | UNKNOWN | TRN 用内部 rankName 字符串 |
| `rank_division` | 同段 division 相关 stat | UNKNOWN | |
| `selected_legend` | `data.segments[type="legend"]` 中带 `isSelected` 的段 | UNKNOWN | |

> TRN 适配器实现前必须先以真实 Key 抓一次真实响应写入 fixture 并固化契约。

---

## 3. 地图轮换（ALS `/maprotation`）

| 系统标准字段 | ALS 原始路径（未验证字段名） | 证据 | 备注 |
|---|---|---|---|
| `mode` | 顶层键：`battle_royale` / `ranked` / `ltm` / `arenas` / `arenasRanked` / `control` | INFERRED | 需 Key 验证实际键名 |
| `current_map` | `<mode>.current.map` | INFERRED | |
| `current_map_code` | `<mode>.current.code` | INFERRED | 如 "WE"/"SP" |
| `current_start_at` | `<mode>.current.start`（epoch 秒） | INFERRED | 转 UTC 入库 |
| `current_end_at` | `<mode>.current.end` | INFERRED | |
| `next_map` | `<mode>.next.map` | INFERRED | |
| `remaining_secs` | `<mode>.remainingSecs` | INFERRED | 或由 end-now 计算 |
| `season` | `season.season` / `season.dateStart` / `season.dateEnd` | INFERRED | 赛季信息可选 |
| `predator_threshold` | `predator.{PC,PS4,X1,SWITCH}.rankScore` | INFERRED | 地图接口顺带返回，勿作主源（主源用 JumpMaster） |

> 该结构整体为 `INFERRED`（文档描述能力、未给示例 JSON）。生产接入前必须用 Key 抓真实响应替换 `fixtures/providers/als/maprotation.unverified-schema.json`。

---

## 4. Predator 门槛（JumpMaster `/misc/predThreshold`，主源）

| 系统标准字段 | JumpMaster 原始路径 | 证据 | 备注 |
|---|---|---|---|
| `platform` | 顶层键 `PC` / `Playstation` / `Xbox` / `Switch` | VERIFIED | 映射为系统枚举（PC/PLAYSTATION/XBOX/SWITCH） |
| `threshold_rp` | `<platform>.value` | VERIFIED | 如 16000 |
| `masters_count` | `<platform>.count` | VERIFIED | 捕获时 0，赛季进行中复核 |
| `captured_at` | `timestamp`（epoch 秒） | VERIFIED | 转 UTC |

### 4.1 备源 ALS `/predator`（需 Key）
返回各平台 RP/AP 门槛与 Masters 数（DOCUMENTED，字段名未验证）。

---

## 5. 对局（三层来源合并，PRD §3.3/§10）

系统标准 `matches` / `match_player_stats` 字段来自多来源字段级合并，来源优先级：
`CLIENT_CONFIRMED > MANUAL_CONFIRMED > API > ESTIMATED`。

| 系统字段 | 可能来源与原始路径 | 证据 |
|---|---|---|
| `external_match_id` | ALS /games 响应对局 id（字段未验证）；TRN matches id（未验证）；CLIENT 自定 | UNKNOWN |
| `mode` / `map_name` | ALS /games（`mode` 参数过滤值 BATTLE_ROYALE/ARENAS/UNKNOWN）；CLIENT 手工/OCR | DOCUMENTED（参数）/ UNKNOWN（字段） |
| `started_at` | ALS /games；CLIENT 本地时间 | UNKNOWN |
| `kills/assists/damage/placement` | ALS /games 或 TRN matches 段（字段未验证）；**CLIENT 手工/OCR 为主** | UNKNOWN |
| `rank_before/after/delta` | CLIENT 赛后截图确认；否则两次 Rank 快照差值（标 `estimated=true`） | INFERRED |
| `teammates_json` | 无 Provider 文档支持 → 仅 CLIENT 手工录入 | UNKNOWN |
| `weapons_json` | 仅 CLIENT 手工/未来 OCR | UNKNOWN |

**去重指纹（无外部 ID 时，PRD §10.1）：** `playerId + startTime 时间窗 + mode + map + legend`。

---

## 6. 商店（无远程，管理员手工）

`shop_snapshots` / `shop_items` 字段由管理员表单或 JSON 导入填充；**无第三方映射**。导入 JSON 时按 PRD §3.5 字段校验：
`external_item_id / name / category / legend_or_weapon / rarity / image_url / price / currency / bundle_json / starts_at / ends_at`。

---

## 7. 字段级证据与校验要求

- 所有 `INFERRED` 字段在 Provider 契约测试中必须标注「未验证」，接入真实数据时先以脚本抓取真实响应替换 fixture。
- `kd=-1`、`count=0`、`ladderPos=0` 这类「哨兵值」不得当真实 0 入库；按空值或单独标记处理。
- 所有时间字段统一转 UTC epoch/ISO 入库（PRD §2.2 O-004）。
- 前台公共 DTO 永不暴露 `ea_uid`、`provider_player_id`、`ea_id`、API Key（PRD §12.1）。
