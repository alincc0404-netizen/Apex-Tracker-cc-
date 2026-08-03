# 公共组件清单

## 应用骨架

- `AppShell`
- `AppHeader`
- `DesktopNavigation`
- `MobileNavigation`
- `PageContainer`
- `PageHero`
- `StatusFooter`

## 基础视觉组件

- `TechPanel`
- `SectionHeader`
- `AngularButton`
- `FilterSelect`
- `FilterDrawer`
- `MetricCard`
- `StatValue`
- `StatusDot`
- `DataFreshnessBadge`
- `SourceBadge`
- `CompletenessBadge`
- `RankDelta`
- `CountdownTimer`
- `GameAsset`
- `SkeletonPanel`
- `EmptyState`
- `ErrorState`
- `StaleDataNotice`

## 玩家和 Rank

- `PlayerAvatar`
- `PlayerIdentity`
- `PlayerCard`
- `RankBadge`
- `RankSummary`
- `RankLeaderboard`
- `RankTrendChart`
- `PlayerStatsGrid`

## 地图

- `MapRotationCard`
- `MapModeTabs`
- `MapTimeline`
- `MapStatusPanel`

## 对局

- `MatchFilters`
- `MatchTable`
- `MatchCard`
- `MatchRow`
- `MatchQuickPreview`
- `MatchDetailSummary`
- `MatchSquadList`
- `MatchPagination`

## 商店

- `ShopCategoryTabs`
- `ShopFilters`
- `FeaturedShopCarousel`
- `ShopItemCard`
- `ShopGrid`
- `ShopRefreshStatus`

## 后台

- `AdminShell`
- `AdminSidebar`
- `AdminDataTable`
- `PlayerBindingDialog`
- `ProviderStatusCard`
- `SyncJobTable`
- `CollectorDeviceTable`
- `AuditLogTable`

## 组件约束

- 页面不应自行复制 `TechPanel` 样式；
- 所有状态颜色通过组件语义属性控制；
- DTO 与展示模型分离；
- 表格和移动卡片使用同一数据源；
- 倒计时只接收开始/结束时间，不直接依赖 Provider；
- 图片错误统一降级；
- 每个公共组件有基础单元测试或 Story/演示页。
