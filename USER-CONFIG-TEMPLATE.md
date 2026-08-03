# 用户配置填写表

只填写你已经确定的内容。未确定项保留默认值，不应阻止 Codex 开发。

## 1. 项目基础

```yaml
project_name: Apex Friends Tracker
repository_name: apex-friends-tracker
development_branch: feat/v1-initial-build
primary_language: zh-CN
public_site: true
supported_platforms:
  - Steam
  - EA App
```

## 2. 品牌（可暂时不填）

```yaml
site_title: Apex Friends Tracker
site_subtitle: 好友战绩与排位总览
logo_path: 使用原创占位 Logo
footer_notice: 非 EA 或 Respawn 官方产品
```

## 3. 测试账号（Provider Spike 时填写）

不要把 UID、Cookie 或密码提交到 Git。

```yaml
test_player:
  platform: Steam 或 EA App
  ea_id: 在本地私密提供
  current_rank: 可选，用于核对接口
  recently_played_ranked: true 或 false
```

## 4. API 配置（有密钥后只写入本地 .env）

```yaml
player_provider: fixture
map_provider: fixture
match_provider: fixture
shop_provider: fixture
```

真实 Provider 必须由阶段 0 验证后确定，不能仅凭记忆写死。

## 5. 首批公开玩家（后台完成后填写）

```yaml
players:
  - public_name: 示例玩家
    platform: Steam
    ea_id: 后台私密录入
    show_matches: true
    show_online_status: false
    consent_confirmed: true
```

## 6. 服务器（本地验收后填写）

```yaml
server:
  os: 例如 Ubuntu 24.04 LTS
  cpu: 未填写
  memory_gb: 未填写
  disk_free_gb: 未填写
  docker_installed: 未填写
  existing_reverse_proxy: none / nginx / caddy
  other_apps_running: 未填写
```

不要把 SSH 私钥或服务器密码写入本文件。

## 7. 域名（部署前填写）

```yaml
deployment:
  domain: 例如 apex.example.com
  dns_provider: 未填写
  dns_points_to_server: false
  https: true
```

## 8. 管理员（部署时通过 .env 或 CLI 创建）

```yaml
admin:
  username: admin
  password: 不写入本文档
```

## 9. 客户端默认设置

```yaml
collector:
  target_os:
    - Windows 10
    - Windows 11
  upload_screenshots: false
  local_ocr: true
  require_user_confirmation: true
  auto_update: false
```

## 10. 当前确认结论

```yaml
confirmed_decisions:
  account_binding: 仅后台管理员绑定
  frontend_binding_entry: 不显示
  player_visibility: 所有启用玩家公开
  match_collection: API 优先，本地客户端补充
  visual_style: 深色竞技数据面板
  development_order: Provider验证 -> Mock完整产品 -> 真实接口 -> 部署
```
