<script setup lang="ts">
import type { PublicPlayer } from '~/types/api'
import { formatDateTime } from '~/utils/format'

const props = defineProps<{ player: PublicPlayer }>()

const status = computed(() => {
  if (props.player.dataStatus === 'delayed') return { className: 'badge-warn', label: '数据延迟' }
  if (props.player.dataStatus === 'unavailable') return { className: 'badge-negative', label: '暂不可用' }
  return null
})
</script>

<template>
  <NuxtLink :to="`/players/${player.slug}`" class="card card-hover summary-card">
    <div class="summary-card-top">
      <LegendPortrait
        :legend-key="player.legendKey"
        :legend-name="player.legendNameZh"
        size="thumb"
        ratio="1 / 1"
      />
      <div class="summary-card-identity">
        <div class="summary-card-name">{{ player.displayName }}</div>
        <div class="summary-card-meta">
          <span class="badge"><ValueText :value="player.rank" missing="未定级" /></span>
          <span>{{ player.legendNameZh }}</span>
        </div>
      </div>
      <span v-if="status" :class="['badge', status.className]">{{ status.label }}</span>
    </div>
    <div class="summary-card-stats">
      <div><span class="label">RP</span><b class="num"><ValueText :value="player.rp" /></b></div>
      <div><span class="label">最近变化</span><b><RpDelta :value="player.rpDelta" /></b></div>
    </div>
    <div class="summary-card-foot text-secondary">
      <span>最近活跃</span>
      <span>{{ player.lastSyncedAt ? formatDateTime(player.lastSyncedAt) : '暂无数据' }}</span>
    </div>
  </NuxtLink>
</template>

<style scoped>
.summary-card { display: block; min-width: 0; padding: 14px; }
.summary-card-top { display: flex; align-items: center; gap: 10px; min-width: 0; }
.summary-card-top > :first-child { width: 48px; flex: 0 0 48px; border-radius: 10px; overflow: hidden; }
.summary-card-identity { min-width: 0; flex: 1; }
.summary-card-name { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.summary-card-meta { display: flex; gap: 8px; align-items: center; margin-top: 4px; color: var(--text-secondary); font-size: 11px; }
.summary-card-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px; }
.summary-card-stats > div { display: flex; flex-direction: column; gap: 3px; }
.summary-card-stats .label { color: var(--text-secondary); font-size: 11px; }
.summary-card-stats b { font-size: 16px; }
.summary-card-foot { display: flex; justify-content: space-between; gap: 8px; margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--border-subtle); font-size: 11px; }
</style>
