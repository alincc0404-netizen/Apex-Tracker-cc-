<script setup lang="ts">
import type { PlayerDetail, PublicChange } from '~/types/api'
import { formatDateTime, todayStr, dayStartUtc } from '~/utils/format'

const route = useRoute()
const slug = computed(() => String(route.params.slug))

const { data: playerData, status: playerStatus, error: playerError } = await useFetch<{
  player: PlayerDetail
}>(() => `/api/public/players/${slug.value}`)

const { data: changesData, status: changesStatus } = await useFetch<{ changes: PublicChange[] }>(
  () => `/api/public/players/${slug.value}/changes`
)

const player = computed(() => playerData.value?.player ?? null)
const changes = computed(() => changesData.value?.changes ?? [])

/* ---------- 筛选 ---------- */
type TimeFilter = 'today' | '7d' | '30d' | 'custom'
const timeFilter = ref<TimeFilter>('7d')
const customDate = ref(todayStr())
const heroFilter = ref('all')
const rpFilter = ref<'all' | 'up' | 'down'>('all')

const heroOptions = computed(() => {
  const seen = new Set<string>()
  const out: { key: string; nameZh: string }[] = []
  for (const c of changes.value) {
    const key = c.legendKey ?? 'unknown'
    if (!seen.has(key)) {
      seen.add(key)
      out.push({ key, nameZh: c.legendNameZh })
    }
  }
  return out
})

const filteredChanges = computed(() => {
  const now = Date.now()
  let start: number
  let end: number
  if (timeFilter.value === 'today') {
    start = dayStartUtc(todayStr())
    end = start + 86400_000
  } else if (timeFilter.value === '7d') {
    start = now - 7 * 86400_000
    end = now + 1
  } else if (timeFilter.value === '30d') {
    start = now - 30 * 86400_000
    end = now + 1
  } else {
    start = dayStartUtc(customDate.value)
    end = start + 86400_000
  }

  return changes.value.filter((c) => {
    const t = Date.parse(c.detectedAt)
    if (t < start || t >= end) return false
    if (heroFilter.value !== 'all' && c.legendKey !== heroFilter.value) return false
    if (rpFilter.value === 'up' && (c.rpDelta == null || c.rpDelta <= 0)) return false
    if (rpFilter.value === 'down' && (c.rpDelta == null || c.rpDelta >= 0)) return false
    return true
  })
})

const statusBadge = computed(() => {
  switch (player.value?.dataStatus) {
    case 'delayed':
      return { cls: 'badge-warn', text: '数据同步延迟' }
    case 'unavailable':
      return { cls: 'badge-negative', text: '暂不可用' }
    default:
      return null
  }
})

const playerErrorMessage = computed(() => {
  const payload = playerError.value?.data as { message?: string } | undefined
  return payload?.message
})
</script>

<template>
  <div>
    <NuxtLink to="/players" class="back-link">← 返回玩家列表</NuxtLink>

    <StatusBox v-if="playerError" type="error" title="玩家不存在" :message="playerErrorMessage" />

    <template v-else>
      <!-- 概览 -->
      <section class="card card-pad profile" v-if="player">
        <div class="profile-header">
          <div class="profile-avatar">
            <AssetImage :src="player.legendImage" :alt="player.legendNameZh" ratio="1 / 1" />
          </div>
          <div>
            <div class="profile-name">
              {{ player.displayName }}
              <span class="badge"><ValueText :value="player.rank" missing="未定级" /></span>
              <span v-if="statusBadge" :class="['badge', statusBadge.cls]">{{ statusBadge.text }}</span>
            </div>
            <div class="player-sub text-secondary">
              PC <span v-if="player.sourceNote">· {{ player.sourceNote }}</span> · 当前英雄 {{ player.legendNameZh }}
            </div>
            <div class="profile-stats">
              <div class="profile-stat">
                <div class="label">RP</div>
                <div class="value num">
                  <ValueText :value="player.rp" />
                  <RpDelta :value="player.rpDelta" />
                </div>
              </div>
              <div class="profile-stat">
                <div class="label">累计击杀</div>
                <div class="value num"><ValueText :value="player.totalKills" /></div>
              </div>
              <div class="profile-stat">
                <div class="label">最近同步</div>
                <div class="value" style="font-size: 13px">{{ player.lastSyncedAt ? formatDateTime(player.lastSyncedAt) : '—' }}</div>
              </div>
            </div>
            <div style="margin-top: 14px">
              <NuxtLink :to="`/cards/create?slug=${player.slug}`" class="btn btn-primary">
                生成战绩卡片
              </NuxtLink>
            </div>
          </div>
        </div>
      </section>
      <StatusBox v-else-if="playerStatus === 'pending'" type="loading" message="正在加载玩家…" />

      <!-- 战绩变化记录 -->
      <section style="margin-top: 28px">
        <div class="flex-between">
          <h2 class="section-title" style="margin: 0">战绩变化记录</h2>
        </div>
        <p class="note text-secondary">
          本记录根据两次 API 快照差异估算，可能合并多局、遗漏数据或无法识别实际使用英雄，不代表官方单局记录。
        </p>

        <!-- 筛选 -->
        <div class="filters card card-pad">
          <div class="filter-item">
            <span class="field-label">时间</span>
            <select v-model="timeFilter" class="select">
              <option value="today">今天</option>
              <option value="7d">近 7 天</option>
              <option value="30d">近 30 天</option>
              <option value="custom">自定义</option>
            </select>
          </div>
          <div v-if="timeFilter === 'custom'" class="filter-item">
            <span class="field-label">日期</span>
            <input v-model="customDate" type="date" class="input" style="width: 150px" />
          </div>
          <div class="filter-item">
            <span class="field-label">英雄</span>
            <select v-model="heroFilter" class="select">
              <option value="all">全部</option>
              <option v-for="h in heroOptions" :key="h.key" :value="h.key">{{ h.nameZh }}</option>
            </select>
          </div>
          <div class="filter-item">
            <span class="field-label">RP 方向</span>
            <select v-model="rpFilter" class="select">
              <option value="all">全部</option>
              <option value="up">正向</option>
              <option value="down">负向</option>
            </select>
          </div>
          <div class="filter-item filter-result">
            <span class="badge">{{ filteredChanges.length }} 条</span>
          </div>
        </div>

        <!-- 列表 -->
        <div v-if="changesStatus === 'pending'" class="state-box" style="margin-top: 16px">
          <StatusBox type="loading" message="正在加载记录…" />
        </div>
        <div v-else-if="filteredChanges.length" class="card" style="margin-top: 16px">
          <ChangeRow v-for="c in filteredChanges" :key="c.id" :change="c" />
        </div>
        <StatusBox
          v-else
          type="empty"
          title="该筛选条件下暂无记录"
          message="调整时间或筛选条件后再看看"
          style="margin-top: 16px"
        />
      </section>
    </template>
  </div>
</template>

<style scoped>
.back-link { font-size: 13px; display: inline-block; margin-bottom: 16px; }
.profile { margin-bottom: 8px; }
.player-sub { margin-top: 4px; font-size: 12px; }
.note { font-size: 12px; margin: 8px 0 14px; line-height: 1.7; }

.filters { display: flex; gap: 14px; flex-wrap: wrap; align-items: flex-end; padding: 14px 16px; }
.filter-item { display: flex; flex-direction: column; }
.filter-result { justify-content: center; }
</style>
