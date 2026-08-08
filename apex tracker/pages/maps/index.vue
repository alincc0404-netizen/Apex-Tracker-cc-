<script setup lang="ts">
import type { MapMode } from '~/types/api'
import { isBattleRoyaleMode } from '~/utils/mode'
import { useCountdown } from '~/composables/useCountdown'

interface MapRotationsResponse {
  dataFreshness: string
  lastUpdatedAt: string
  modes: MapMode[]
}

const { data, refresh, status, error } = await useFetch<MapRotationsResponse>('/api/public/map-rotations')
const modes = computed(() => data.value?.modes ?? [])
const orderedModes = computed(() => [...modes.value].sort((a, b) => {
  const score = (mode: MapMode) => isBattleRoyaleMode(mode.mode) ? 0 : mode.mode === 'ranked' ? 1 : 2
  return score(a) - score(b)
}))
const primaryMode = computed(() => orderedModes.value[0] ?? null)
const earliestEnd = computed(() => {
  const ends = modes.value.map((mode) => mode.currentEndAt ? Date.parse(mode.currentEndAt) : Number.NaN).filter((value) => !Number.isNaN(value))
  return ends.length ? new Date(Math.min(...ends)).toISOString() : null
})
const { expired: anyExpired } = useCountdown(() => earliestEnd.value ?? new Date().toISOString())
let refreshed = false
const refreshMaps = () => refresh()
watch(anyExpired, (value) => {
  if (value && !refreshed) {
    refreshed = true
    refresh()
  }
})
</script>

<template>
  <div>
    <div class="flex-between page-heading">
      <div>
        <p class="section-kicker">ROTATION BOARD</p>
        <h1 class="page-title">地图轮换</h1>
        <p class="text-secondary page-sub">按当前 → 下一张 → 其他模式的层级展示。倒计时归零后由服务端返回最新轮换。</p>
      </div>
      <button type="button" class="btn btn-ghost" @click="refreshMaps">刷新</button>
    </div>

    <div v-if="data?.dataFreshness === 'stale'" class="badge badge-warn freshness">数据同步延迟，以下为最近一次成功数据。</div>
    <StatusBox v-if="status === 'pending'" type="loading" message="正在加载地图轮换" />
    <StatusBox v-else-if="error" type="error" title="地图轮换加载失败" :message="error.message" />
    <template v-else-if="primaryMode">
      <section class="current-board">
        <div class="board-label">
          <p class="section-kicker">CURRENT</p>
          <h2>当前地图</h2>
          <span class="text-secondary">下一张：{{ primaryMode.nextMap.nameZh }}</span>
        </div>
        <MapModeCard :mode="primaryMode" large />
      </section>

      <section class="rotation-layers">
        <div class="flex-between layer-heading">
          <div><p class="section-kicker">NEXT & UPCOMING</p><h2>其他轮换</h2></div>
          <span class="text-secondary">{{ orderedModes.length }} 个模式</span>
        </div>
        <div class="grid-2">
          <MapModeCard v-for="mode in orderedModes.slice(1)" :key="mode.mode" :mode="mode" />
        </div>
      </section>
    </template>
    <StatusBox v-else type="empty" title="暂无可展示的模式" message="服务端尚未返回地图轮换数据。" />
  </div>
</template>

<style scoped>
.page-heading { align-items: end; margin-bottom: 22px; }
.section-kicker { margin: 0 0 6px; color: var(--accent-orange); font-size: 10px; letter-spacing: .16em; font-weight: 700; }
.page-title { margin: 0 0 6px; }
.page-sub { margin: 0; font-size: 13px; }
.freshness { margin-bottom: 16px; }
.current-board { display: grid; grid-template-columns: minmax(170px, 1fr) minmax(0, 3fr); gap: 20px; align-items: end; padding: 18px; border: 1px solid var(--border-subtle); border-radius: var(--radius); background: linear-gradient(135deg, rgba(255,157,66,.08), transparent 42%), var(--bg-raised); }
.board-label h2, .layer-heading h2 { margin: 0 0 7px; font-size: 22px; }
.board-label span { font-size: 12px; line-height: 1.7; }
.current-board :deep(.map-card) { box-shadow: 0 12px 34px rgba(0,0,0,.18); }
.rotation-layers { margin-top: 32px; }
.layer-heading { margin-bottom: 14px; }
@media (max-width: 900px) { .current-board { grid-template-columns: 1fr; } }
@media (max-width: 600px) { .page-heading { align-items: start; flex-direction: column; } .current-board { padding: 12px; } }
</style>
