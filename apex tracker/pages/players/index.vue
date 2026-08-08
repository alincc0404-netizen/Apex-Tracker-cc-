<script setup lang="ts">
import type { PublicPlayer } from '~/types/api'

const { data, status, error } = await useFetch<{ dataFreshness: string; players: PublicPlayer[] }>('/api/public/players')

const query = ref('')
const rankFilter = ref('all')
const activityFilter = ref<'all' | 'normal' | 'delayed' | 'unavailable'>('all')
const sortBy = ref<'recent' | 'rp' | 'delta' | 'name'>('recent')

const rankOptions = computed(() => [...new Set((data.value?.players ?? []).map((player) => player.rank).filter((rank): rank is string => Boolean(rank)))].sort())
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  const players = (data.value?.players ?? []).filter((player) => {
    const matchQuery = !q || player.displayName.toLowerCase().includes(q) || player.slug.toLowerCase().includes(q)
    const matchRank = rankFilter.value === 'all' || player.rank === rankFilter.value
    const matchActivity = activityFilter.value === 'all' || player.dataStatus === activityFilter.value
    return matchQuery && matchRank && matchActivity
  })
  return players.sort((a, b) => {
    if (sortBy.value === 'rp') return (b.rp ?? -Infinity) - (a.rp ?? -Infinity)
    if (sortBy.value === 'delta') return (b.rpDelta ?? -Infinity) - (a.rpDelta ?? -Infinity)
    if (sortBy.value === 'name') return a.displayName.localeCompare(b.displayName, 'zh-CN')
    return (b.lastSyncedAt ?? '').localeCompare(a.lastSyncedAt ?? '')
  })
})
</script>

<template>
  <div>
    <div class="flex-between page-heading">
      <div>
        <p class="section-kicker">FRIENDS DIRECTORY</p>
        <h1 class="page-title">玩家战绩</h1>
        <p class="text-secondary page-sub">只显示后台已绑定并公开的玩家。支持按段位、数据状态与最近活跃排序。</p>
      </div>
      <span v-if="data?.dataFreshness === 'stale'" class="badge badge-warn">数据延迟</span>
    </div>

    <div class="player-filters card card-pad">
      <div class="filter-search">
        <label class="field-label" for="player-search">搜索玩家</label>
        <input id="player-search" v-model="query" type="search" class="input" placeholder="显示名或 slug" />
      </div>
      <div>
        <label class="field-label" for="rank-filter">段位</label>
        <select id="rank-filter" v-model="rankFilter" class="select">
          <option value="all">全部段位</option>
          <option v-for="rank in rankOptions" :key="rank" :value="rank">{{ rank }}</option>
        </select>
      </div>
      <div>
        <label class="field-label" for="activity-filter">状态</label>
        <select id="activity-filter" v-model="activityFilter" class="select">
          <option value="all">全部状态</option>
          <option value="normal">正常</option>
          <option value="delayed">延迟</option>
          <option value="unavailable">不可用</option>
        </select>
      </div>
      <div>
        <label class="field-label" for="sort-by">排序</label>
        <select id="sort-by" v-model="sortBy" class="select">
          <option value="recent">最近活跃</option>
          <option value="rp">RP 高到低</option>
          <option value="delta">最近变化</option>
          <option value="name">名称</option>
        </select>
      </div>
      <span class="badge result-count">{{ filtered.length }} 名玩家</span>
    </div>

    <StatusBox v-if="status === 'pending'" type="loading" message="正在加载玩家" />
    <StatusBox v-else-if="error" type="error" title="玩家数据加载失败" :message="error.message" />
    <div v-else-if="filtered.length" class="grid-cards player-grid">
      <PlayerSummaryCard v-for="player in filtered" :key="player.slug" :player="player" />
    </div>
    <StatusBox v-else type="empty" title="没有匹配的玩家" message="调整搜索或筛选条件后再试。" />
  </div>
</template>

<style scoped>
.page-heading { align-items: end; margin-bottom: 22px; }
.section-kicker { margin: 0 0 6px; color: var(--accent-orange); font-size: 10px; letter-spacing: .16em; font-weight: 700; }
.page-title { margin: 0 0 6px; }
.page-sub { margin: 0; font-size: 13px; }
.player-filters { display: grid; grid-template-columns: minmax(220px, 1.6fr) repeat(3, minmax(130px, 1fr)) auto; align-items: end; gap: 12px; margin-bottom: 20px; }
.player-filters > div { min-width: 0; }
.filter-search { min-width: 0; }
.result-count { align-self: end; min-height: 44px; padding: 0 10px; justify-content: center; }
.player-grid { margin-top: 20px; }
@media (max-width: 900px) {
  .player-filters { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .filter-search { grid-column: 1 / -1; }
  .result-count { justify-self: start; }
}
@media (max-width: 600px) {
  .page-heading { align-items: start; flex-direction: column; }
  .player-filters { grid-template-columns: 1fr; }
  .filter-search { grid-column: auto; }
}
</style>
