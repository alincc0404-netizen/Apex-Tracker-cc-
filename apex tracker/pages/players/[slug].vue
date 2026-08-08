<script setup lang="ts">
import type { PlayerDetail, PublicChange } from '~/types/api'
import { dayStartUtc, formatDateTime, todayStr } from '~/utils/format'
import { buildRpTrend, calculateRangeStats, getLegendUsage } from '~/utils/player-stats'

const route = useRoute()
const slug = computed(() => String(route.params.slug))
const { data: playerData, status: playerStatus, error: playerError } = await useFetch<{ player: PlayerDetail }>(() => `/api/public/players/${slug.value}`)
const { data: changesData, status: changesStatus, error: changesError } = await useFetch<{ changes: PublicChange[] }>(() => `/api/public/players/${slug.value}/changes`)

const player = computed(() => playerData.value?.player ?? null)
const changes = computed(() => changesData.value?.changes ?? [])
type TimeFilter = 'today' | '7d' | '30d'
const timeFilter = ref<TimeFilter>('7d')
const heroFilter = ref('all')
const rpFilter = ref<'all' | 'up' | 'down'>('all')

const heroOptions = computed(() => {
  const seen = new Set<string>()
  return changes.value.reduce<{ key: string; nameZh: string }[]>((options, change) => {
    const key = change.legendKey ?? 'unknown'
    if (!seen.has(key)) {
      seen.add(key)
      options.push({ key, nameZh: change.legendNameZh })
    }
    return options
  }, [])
})

const filteredChanges = computed(() => {
  const now = Date.now()
  const start = timeFilter.value === 'today'
    ? dayStartUtc(todayStr())
    : now - (timeFilter.value === '7d' ? 7 : 30) * 86400_000
  const end = timeFilter.value === 'today' ? start + 86400_000 : now + 1
  return changes.value.filter((change) => {
    const timestamp = Date.parse(change.detectedAt)
    const legendMatches = heroFilter.value === 'all' || (heroFilter.value === 'unknown' ? change.legendKey == null : change.legendKey === heroFilter.value)
    const directionMatches = rpFilter.value === 'all'
      || (rpFilter.value === 'up' && (change.rpDelta ?? 0) > 0)
      || (rpFilter.value === 'down' && (change.rpDelta ?? 0) < 0)
    return timestamp >= start && timestamp < end && legendMatches && directionMatches
  })
})

const stats = computed(() => calculateRangeStats(filteredChanges.value))
const trend = computed(() => buildRpTrend(player.value?.rp ?? null, filteredChanges.value))
const popularLegends = computed(() => getLegendUsage(filteredChanges.value))
const statusBadge = computed(() => {
  if (player.value?.dataStatus === 'delayed') return { className: 'badge-warn', label: '数据同步延迟' }
  if (player.value?.dataStatus === 'unavailable') return { className: 'badge-negative', label: '暂不可用' }
  return null
})
const playerErrorMessage = computed(() => (playerError.value?.data as { message?: string } | undefined)?.message)
const detailErrorMessage = computed(() => playerErrorMessage.value || changesError.value?.message || '请稍后重试。')
const statValue = (value: number | null) => value == null ? '暂无数据' : value.toLocaleString('en-US')
const rpTone = computed<'default' | 'positive' | 'negative' | 'muted'>(() => {
  if (stats.value.rpDelta == null) return 'muted'
  return stats.value.rpDelta > 0 ? 'positive' : stats.value.rpDelta < 0 ? 'negative' : 'default'
})
</script>

<template>
  <div>
    <NuxtLink to="/players" class="back-link">← 返回玩家列表</NuxtLink>
    <StatusBox v-if="playerError" type="error" title="玩家不存在" :message="detailErrorMessage" />

    <template v-else>
      <StatusBox v-if="playerStatus === 'pending'" type="loading" message="正在加载玩家" />
      <template v-else-if="player">
        <section class="profile-hero card">
          <div class="profile-copy">
            <p class="section-kicker">PLAYER PROFILE</p>
            <div class="profile-name">
              <h1>{{ player.displayName }}</h1>
              <span class="badge"><ValueText :value="player.rank" missing="未定级" /></span>
              <span v-if="statusBadge" :class="['badge', statusBadge.className]">{{ statusBadge.label }}</span>
            </div>
            <p class="profile-meta text-secondary">PC · {{ player.sourceNote || '来源未知' }} · 当前英雄 {{ player.legendNameZh }}</p>
            <div class="profile-primary">
              <div><span class="label">当前 RP</span><strong class="num"><ValueText :value="player.rp" /></strong></div>
              <div><span class="label">最近变化</span><strong><RpDelta :value="player.rpDelta" /></strong></div>
            </div>
            <p class="profile-sync text-secondary">最近活跃：{{ player.lastSyncedAt ? formatDateTime(player.lastSyncedAt) : '暂无数据' }}</p>
            <NuxtLink :to="`/cards/create?slug=${player.slug}`" class="btn btn-primary">生成战绩卡片</NuxtLink>
          </div>
          <div class="profile-portrait"><LegendPortrait :legend-key="player.legendKey" :legend-name="player.legendNameZh" size="full" ratio="4 / 5" loading="eager" /></div>
        </section>

        <section class="estimate-note card card-pad">
          <strong>估算说明</strong>
          <span class="text-secondary">以下记录由两次 API 快照差异推算，可能合并多局或遗漏数据，不代表官方单局记录。缺失字段统一显示“暂无数据”。</span>
        </section>

        <section class="stat-grid">
          <StatTile label="RP 变化" :value="stats.rpDelta == null ? '暂无数据' : `${stats.rpDelta > 0 ? '+' : ''}${stats.rpDelta}`" :tone="rpTone" :hint="`${timeFilter === 'today' ? '今天' : timeFilter === '7d' ? '最近 7 天' : '最近 30 天'}`" />
          <StatTile label="估算击杀" :value="statValue(stats.kills)" hint="记录完整时汇总" />
          <StatTile label="估算伤害" :value="statValue(stats.damage)" hint="缺失时显示暂无数据" tone="muted" />
          <StatTile label="变化记录" :value="stats.recordCount" :hint="stats.mergeSuspectedCount ? `${stats.mergeSuspectedCount} 条疑似合并` : '暂无风险标记'" />
        </section>

        <section class="analytics-grid">
          <div class="card card-pad">
            <div class="flex-between block-heading"><h2>RP 趋势</h2><span class="text-secondary">{{ filteredChanges.length }} 条记录</span></div>
            <RpTrendChart :points="trend" />
          </div>
          <div class="card card-pad">
            <div class="block-heading"><h2>常用英雄</h2><span class="text-secondary">按当前范围出现次数</span></div>
            <div v-if="popularLegends.length" class="legend-usage">
              <div v-for="legend in popularLegends" :key="legend.key ?? legend.nameZh" class="legend-usage-row">
                <LegendPortrait :legend-key="legend.key" :legend-name="legend.nameZh" size="thumb" ratio="1 / 1" />
                <span>{{ legend.nameZh }}</span>
                <b class="num">{{ legend.count }}</b>
              </div>
            </div>
            <StatusBox v-else type="empty" title="暂无英雄数据" message="当前筛选范围没有英雄记录。" />
          </div>
        </section>

        <section class="records-section">
          <div class="flex-between block-heading"><div><p class="section-kicker">SNAPSHOT DELTAS</p><h2>战绩变化记录</h2></div><span class="badge">{{ filteredChanges.length }} 条</span></div>
          <div class="filters card card-pad">
            <div><label class="field-label" for="time-filter">时间范围</label><select id="time-filter" v-model="timeFilter" class="select"><option value="today">今天</option><option value="7d">最近 7 天</option><option value="30d">最近 30 天</option></select></div>
            <div><label class="field-label" for="hero-filter">英雄</label><select id="hero-filter" v-model="heroFilter" class="select"><option value="all">全部英雄</option><option v-for="hero in heroOptions" :key="hero.key" :value="hero.key">{{ hero.nameZh }}</option></select></div>
            <div><label class="field-label" for="rp-filter">RP 方向</label><select id="rp-filter" v-model="rpFilter" class="select"><option value="all">全部</option><option value="up">上分</option><option value="down">掉分</option></select></div>
          </div>
          <StatusBox v-if="changesStatus === 'pending'" type="loading" message="正在加载记录" />
          <StatusBox v-else-if="changesError" type="error" title="记录加载失败" :message="changesError.message" />
          <RecordTimeline v-else-if="filteredChanges.length" :changes="filteredChanges" />
          <StatusBox v-else type="empty" title="当前范围暂无记录" message="调整时间范围或筛选条件后再试。" />
        </section>
      </template>
    </template>
  </div>
</template>

<style scoped>
.back-link { display: inline-block; margin-bottom: 16px; font-size: 13px; }
.section-kicker { margin: 0 0 6px; color: var(--accent-orange); font-size: 10px; letter-spacing: .16em; font-weight: 700; }
.profile-hero { display: grid; grid-template-columns: minmax(0, 1fr) minmax(220px, 34%); min-height: 300px; overflow: hidden; background: linear-gradient(110deg, var(--bg-card) 0 62%, rgba(227,72,62,.12)); }
.profile-copy { padding: 28px; align-self: center; }
.profile-name { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; }
.profile-name h1 { margin: 0; font-size: clamp(24px, 4vw, 38px); letter-spacing: -.03em; }
.profile-meta, .profile-sync { font-size: 12px; }
.profile-primary { display: flex; flex-wrap: wrap; gap: 28px; margin: 24px 0 8px; }
.profile-primary > div { display: flex; flex-direction: column; gap: 4px; }
.profile-primary .label { color: var(--text-secondary); font-size: 11px; }
.profile-primary strong { font-size: 22px; }
.profile-copy .btn { margin-top: 10px; }
.profile-portrait { align-self: stretch; min-height: 300px; background: var(--bg-raised); }
.profile-portrait :deep(.media-frame) { height: 100%; }
.estimate-note { display: flex; gap: 12px; align-items: baseline; margin-top: 16px; font-size: 12px; line-height: 1.7; }
.stat-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-top: 16px; }
.analytics-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 16px; margin-top: 16px; }
.block-heading { margin-bottom: 12px; }
.block-heading h2 { margin: 0; font-size: 18px; }
.block-heading > span, .block-heading .text-secondary { font-size: 11px; }
.legend-usage { display: flex; flex-direction: column; gap: 10px; }
.legend-usage-row { display: grid; grid-template-columns: 34px 1fr auto; align-items: center; gap: 10px; min-height: 40px; }
.legend-usage-row > :first-child { width: 34px; border-radius: 5px; overflow: hidden; }
.records-section { margin-top: 34px; }
.filters { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; }
.filters > div { min-width: 140px; }
@media (max-width: 900px) { .analytics-grid { grid-template-columns: 1fr; } .stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 600px) { .profile-hero { grid-template-columns: 1fr; } .profile-portrait { min-height: 220px; max-height: 300px; } .profile-copy { padding: 20px; } .estimate-note { flex-direction: column; gap: 4px; } .stat-grid { gap: 8px; } .stat-tile { padding: 12px; } .filters { flex-direction: column; } .filters > div { width: 100%; } .filters .select { width: 100%; } }
</style>
