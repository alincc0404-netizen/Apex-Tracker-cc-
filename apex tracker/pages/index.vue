<script setup lang="ts">
import type { MapMode, PlayersResponse, PublicPlayer } from '~/types/api'
import { formatDateTime } from '~/utils/format'
import { isBattleRoyaleMode } from '~/utils/mode'

interface MapRotationsResponse {
  dataFreshness: string
  lastUpdatedAt: string
  modes: MapMode[]
}

const { data: maps, status: mapsStatus, error: mapsError } = await useFetch<MapRotationsResponse>('/api/public/map-rotations')
const { data: players, status: playersStatus, error: playersError } = await useFetch<PlayersResponse>('/api/public/players')

const search = ref('')
const brMode = computed(() => maps.value?.modes.find((mode) => isBattleRoyaleMode(mode.mode)))
const rankedMode = computed(() => maps.value?.modes.find((mode) => mode.mode === 'ranked'))
const recentPlayers = computed<PublicPlayer[]>(() => [...(players.value?.players ?? [])]
  .sort((a, b) => (b.lastSyncedAt ?? '').localeCompare(a.lastSyncedAt ?? ''))
  .slice(0, 6))
const searchResults = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return []
  return (players.value?.players ?? []).filter((player) =>
    player.displayName.toLowerCase().includes(query) || player.slug.toLowerCase().includes(query)
  ).slice(0, 5)
})
const dataFreshness = computed(() => maps.value?.dataFreshness === 'stale' || players.value?.dataFreshness === 'stale')
const errorMessage = computed(() => mapsError.value?.message || playersError.value?.message || '服务暂时不可用，请稍后重试。')
</script>

<template>
  <div>
    <section class="home-hero">
      <div class="home-hero-copy">
        <p class="hero-tag">APEX LEGENDS · FRIEND TRACKER</p>
        <h1 class="hero-title">不开游戏，也能看见<br><span class="brand-accent">朋友们的战绩变化</span></h1>
        <p class="hero-sub text-secondary">地图轮换、段位变化和可分享的战绩卡片，一页查看。</p>
        <div class="home-search" role="search">
          <label class="field-label" for="home-player-search">搜索玩家</label>
          <input id="home-player-search" v-model="search" class="input" type="search" placeholder="输入显示名或 slug" />
          <div v-if="searchResults.length" class="search-results card">
            <NuxtLink v-for="player in searchResults" :key="player.slug" :to="`/players/${player.slug}`" class="search-result">
              <LegendPortrait :legend-key="player.legendKey" :legend-name="player.legendNameZh" size="thumb" ratio="1 / 1" />
              <span>{{ player.displayName }}</span>
              <span class="text-secondary">{{ player.rank || '未定级' }}</span>
            </NuxtLink>
          </div>
          <p v-else-if="search" class="search-empty text-secondary">没有匹配的公开玩家。</p>
        </div>
      </div>
      <div class="home-hero-map">
        <div class="section-kicker">当前排位轮换</div>
        <NuxtLink v-if="rankedMode" to="/maps" class="map-link">
          <MapModeCard :mode="rankedMode" large />
        </NuxtLink>
        <StatusBox v-else-if="mapsStatus === 'pending'" type="loading" message="正在加载地图轮换" />
        <StatusBox v-else type="empty" title="暂无排位轮换" message="地图数据暂时不可用" />
      </div>
    </section>

    <div v-if="dataFreshness" class="freshness-banner badge badge-warn">数据同步延迟，以下展示最近一次成功数据。</div>
    <StatusBox v-if="mapsError || playersError" type="error" title="部分数据加载失败" :message="errorMessage" />

    <section class="section-block">
      <div class="flex-between section-heading">
        <div>
          <p class="section-kicker">FRIENDS OVERVIEW</p>
          <h2 class="section-title">好友玩家与最近变化</h2>
        </div>
        <NuxtLink to="/players" class="more-link">全部玩家 →</NuxtLink>
      </div>
      <div v-if="playersStatus === 'pending'" class="card card-pad"><StatusBox type="loading" message="正在加载玩家" /></div>
      <div v-else-if="recentPlayers.length" class="friends-panel card">
        <div class="friends-grid">
          <PlayerSummaryCard v-for="player in recentPlayers" :key="player.slug" :player="player" />
        </div>
        <div class="recent-strip">
          <div class="recent-strip-heading">
            <span class="section-kicker">LATEST ACTIVITY</span>
            <span class="text-secondary">按最近同步排序</span>
          </div>
          <NuxtLink v-for="player in recentPlayers.slice(0, 4)" :key="`activity-${player.slug}`" :to="`/players/${player.slug}`" class="activity-row">
            <LegendPortrait :legend-key="player.legendKey" :legend-name="player.legendNameZh" size="thumb" ratio="1 / 1" />
            <span class="activity-name">{{ player.displayName }}</span>
            <span class="activity-value"><RpDelta :value="player.rpDelta" /></span>
            <span class="activity-time text-secondary">{{ player.lastSyncedAt ? formatDateTime(player.lastSyncedAt) : '暂无数据' }}</span>
          </NuxtLink>
        </div>
      </div>
      <StatusBox v-else type="empty" title="暂无公开玩家" message="管理员绑定玩家后，这里会显示好友数据。" />
    </section>

    <section class="home-lower-grid section-block">
      <div>
        <div class="flex-between section-heading">
          <div>
            <p class="section-kicker">BATTLE ROYALE ROTATION</p>
            <h2 class="section-title">大逃杀地图</h2>
          </div>
          <NuxtLink to="/maps" class="more-link">全部轮换 →</NuxtLink>
        </div>
        <NuxtLink v-if="brMode" to="/maps" class="map-link"><MapModeCard :mode="brMode" /></NuxtLink>
        <StatusBox v-else type="empty" title="暂无大逃杀轮换" message="大逃杀地图数据暂时不可用。" />
      </div>
      <div class="cta-card card slant">
        <div>
          <p class="section-kicker">SHARE YOUR SESSION</p>
          <h2>生成战绩卡片</h2>
          <p class="text-secondary">选择玩家与日期，导出和预览使用同一套展示模型。</p>
        </div>
        <NuxtLink to="/cards/create" class="btn btn-primary">开始生成</NuxtLink>
      </div>
    </section>

    <section class="disclaimer card card-pad section-block">
      <h3>数据来源与估算说明</h3>
      <p class="text-secondary">战绩记录来自公开 API 快照差异，可能合并多局、遗漏数据或无法识别实际使用英雄；不代表官方单局记录。伤害缺失统一显示“暂无数据”。数据仅覆盖后台已绑定并公开的玩家。</p>
    </section>
  </div>
</template>

<style scoped>
.home-hero { display: grid; grid-template-columns: 7fr 5fr; gap: 28px; align-items: stretch; padding: 12px 0 8px; }
.home-hero-copy { padding: 24px 0; }
.hero-tag, .section-kicker { margin: 0 0 10px; color: var(--accent-orange); font-size: 11px; letter-spacing: .16em; font-weight: 700; }
.hero-title { margin: 0 0 12px; font-size: clamp(30px, 4vw, 52px); line-height: 1.17; letter-spacing: -.04em; }
.brand-accent { color: var(--accent-red); }
.hero-sub { margin: 0; font-size: 15px; }
.home-search { position: relative; max-width: 470px; margin-top: 34px; }
.search-results { position: absolute; z-index: 3; right: 0; left: 0; margin-top: 6px; padding: 6px; }
.search-result { display: grid; grid-template-columns: 34px 1fr auto; gap: 9px; align-items: center; padding: 7px; color: var(--text-primary); border-radius: 6px; }
.search-result:hover { background: rgba(255,255,255,.06); text-decoration: none; }
.search-result > :first-child { width: 34px; border-radius: 5px; overflow: hidden; }
.search-empty { margin: 7px 0 0; font-size: 12px; }
.home-hero-map { min-width: 0; }
.map-link { display: block; color: inherit; text-decoration: none; }
.map-link:hover { text-decoration: none; }
.freshness-banner { margin-top: 14px; }
.section-block { margin-top: 34px; }
.section-heading { align-items: end; margin-bottom: 14px; }
.section-title { margin: 0; font-size: 20px; }
.section-kicker { margin-bottom: 5px; font-size: 10px; }
.more-link { font-size: 13px; }
.friends-panel { padding: 16px; }
.friends-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.friends-grid :deep(.summary-card) { background: var(--bg-raised); }
.recent-strip { margin-top: 18px; border-top: 1px solid var(--border-subtle); padding-top: 14px; }
.recent-strip-heading { display: flex; justify-content: space-between; align-items: center; font-size: 11px; margin-bottom: 7px; }
.activity-row { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto auto; gap: 10px; align-items: center; min-height: 48px; color: var(--text-primary); border-top: 1px solid rgba(255,255,255,.045); }
.activity-row:hover { text-decoration: none; color: var(--accent-orange); }
.activity-row > :first-child { width: 34px; border-radius: 5px; overflow: hidden; }
.activity-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.activity-value { font-weight: 700; }
.activity-time { font-size: 11px; }
.home-lower-grid { display: grid; grid-template-columns: 7fr 5fr; gap: 28px; align-items: start; }
.cta-card { min-height: 100%; display: flex; flex-direction: column; justify-content: space-between; gap: 22px; padding: 24px; background: linear-gradient(135deg, rgba(227,72,62,.13), var(--bg-card)); border-color: rgba(227,72,62,.32); }
.cta-card h2 { margin: 0 0 8px; font-size: 22px; }
.cta-card p { margin: 0; line-height: 1.7; }
.disclaimer h3 { margin: 0 0 8px; font-size: 14px; }
.disclaimer p { margin: 0; font-size: 12px; line-height: 1.8; }
@media (max-width: 900px) {
  .home-hero, .home-lower-grid { grid-template-columns: 1fr; }
  .home-hero-copy { padding-bottom: 0; }
}
@media (max-width: 600px) {
  .friends-grid { grid-template-columns: 1fr; }
  .activity-row { grid-template-columns: 34px minmax(0, 1fr) auto; }
  .activity-time { display: none; }
  .section-heading { align-items: start; }
}
</style>
