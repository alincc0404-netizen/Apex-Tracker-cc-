<script setup lang="ts">
import type { PublicPlayer } from '~/types/api'
import { formatDateTime } from '~/utils/format'

const props = defineProps<{ player: PublicPlayer }>()

const statusBadge = computed<{ cls: string; text: string } | null>(() => {
  switch (props.player.dataStatus) {
    case 'delayed':
      return { cls: 'badge-warn', text: '数据同步延迟' }
    case 'unavailable':
      return { cls: 'badge-negative', text: '暂不可用' }
    default:
      return null
  }
})
</script>

<template>
  <NuxtLink :to="`/players/${player.slug}`" class="card card-hover player-card">
    <div class="player-card-body">
      <div class="player-avatar">
        <LegendPortrait
          :legend-key="player.legendKey"
          :legend-name="player.legendNameZh"
          ratio="1 / 1"
        />
      </div>
      <div class="player-info">
        <div class="player-name-row">
          <span class="player-name">{{ player.displayName }}</span>
          <span class="badge"><ValueText :value="player.rank" missing="未定级" /></span>
        </div>
        <div class="player-sub">
          <span>PC</span>
          <span v-if="player.sourceNote">· {{ player.sourceNote }}</span>
        </div>
        <div class="player-stats">
          <span><span class="label">RP</span> <b class="num"><ValueText :value="player.rp" /></b></span>
          <span><span class="label">英雄</span> <b>{{ player.legendNameZh }}</b></span>
        </div>
        <div class="player-foot">
          <span class="text-secondary">同步于 {{ player.lastSyncedAt ? formatDateTime(player.lastSyncedAt) : '—' }}</span>
          <span v-if="statusBadge" :class="['badge', statusBadge.cls]">{{ statusBadge.text }}</span>
        </div>
      </div>
    </div>
  </NuxtLink>
</template>

<style scoped>
.player-card { display: block; }
.player-card-body { display: flex; gap: 14px; padding: 16px; }
.player-avatar { width: 72px; height: 72px; border-radius: var(--radius-sm); flex: none; }
.player-info { min-width: 0; flex: 1; }
.player-name-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.player-name { font-size: 16px; font-weight: 700; }
.player-sub { color: var(--text-secondary); font-size: 12px; margin-top: 2px; }
.player-stats { display: flex; gap: 18px; margin-top: 8px; font-size: 13px; }
.player-stats .label { color: var(--text-secondary); font-size: 11px; margin-right: 4px; }
.player-stats b { font-size: 15px; }
.player-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 10px; font-size: 11px; }
</style>
