<script setup lang="ts">
import type { MapMode } from '~/types/api'
import { useCountdown } from '~/composables/useCountdown'

interface MapRotationsResponse {
  dataFreshness: string
  lastUpdatedAt: string
  modes: MapMode[]
}

const { data, refresh, status } = await useFetch<MapRotationsResponse>('/api/public/map-rotations')

const modes = computed(() => data.value?.modes ?? [])
const isStale = computed(() => data.value?.dataFreshness === 'stale')

// 所有模式中最早到期的时刻：归零后触发一次轻量刷新
const earliestEnd = computed(() => {
  const ends = modes.value
    .map((m) => (m.currentEndAt ? Date.parse(m.currentEndAt) : Number.NaN))
    .filter((n) => !Number.isNaN(n))
  return ends.length ? new Date(Math.min(...ends)).toISOString() : null
})

const { expired: anyExpired } = useCountdown(() => earliestEnd.value ?? new Date().toISOString())
let refreshed = false
watch(anyExpired, (v) => {
  if (v && !refreshed) {
    refreshed = true
    refresh()
  }
})
</script>

<template>
  <div>
    <h1 class="page-title">地图轮换</h1>
    <p class="text-secondary page-sub">
      当前及下一张地图，倒计时由服务端返回时间计算。倒计时归零时显示「正在更新」并自动刷新，不自行推断轮换。
    </p>

    <div v-if="isStale" class="badge badge-warn" style="margin-bottom: 16px">
      数据同步延迟，以下为最近一次成功数据
    </div>

    <div v-if="status === 'pending'" class="grid-2">
      <StatusBox type="loading" message="正在加载地图轮换…" />
    </div>
    <div v-else-if="modes.length" class="grid-2">
      <MapModeCard v-for="m in modes" :key="m.mode" :mode="m" />
    </div>
    <StatusBox
      v-else
      type="empty"
      title="暂无可展示的模式"
      message="服务端未返回地图轮换数据"
    />
  </div>
</template>

<style scoped>
.page-title { margin: 0 0 6px; }
.page-sub { margin: 0 0 24px; font-size: 13px; }
</style>
