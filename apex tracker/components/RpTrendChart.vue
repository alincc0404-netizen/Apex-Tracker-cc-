<script setup lang="ts">
import type { TrendPoint } from '~/utils/player-stats'

const props = defineProps<{ points: TrendPoint[] }>()
const width = 640
const height = 210
const pad = { top: 22, right: 22, bottom: 34, left: 48 }
const minRp = computed(() => Math.min(...props.points.map((point) => point.rp), 0))
const maxRp = computed(() => Math.max(...props.points.map((point) => point.rp), 1))
const xFor = (index: number) => pad.left + (props.points.length <= 1 ? (width - pad.left - pad.right) / 2 : index * (width - pad.left - pad.right) / (props.points.length - 1))
const yFor = (rp: number) => pad.top + (maxRp.value === minRp.value ? (height - pad.top - pad.bottom) / 2 : (maxRp.value - rp) * (height - pad.top - pad.bottom) / (maxRp.value - minRp.value))
const polyline = computed(() => props.points.map((point, index) => `${xFor(index)},${yFor(point.rp)}`).join(' '))
const latest = computed(() => props.points.at(-1))
</script>

<template>
  <div class="trend-chart">
    <div v-if="points.length" class="trend-summary text-secondary">当前 RP <b class="num">{{ latest?.rp ?? '暂无数据' }}</b></div>
    <div v-if="points.length" class="chart-wrap">
      <svg :viewBox="`0 0 ${width} ${height}`" role="img" aria-label="RP 趋势图">
        <line :x1="pad.left" :x2="width - pad.right" :y1="pad.top" :y2="pad.top" class="grid-line" />
        <line :x1="pad.left" :x2="width - pad.right" :y1="height - pad.bottom" :y2="height - pad.bottom" class="grid-line" />
        <polyline :points="polyline" class="trend-line" />
        <circle v-for="(point, index) in points" :key="`${point.timestamp}-${index}`" :cx="xFor(index)" :cy="yFor(point.rp)" r="4" class="trend-point" />
        <text :x="pad.left - 8" :y="pad.top + 4" text-anchor="end" class="axis-label">{{ maxRp }}</text>
        <text :x="pad.left - 8" :y="height - pad.bottom + 4" text-anchor="end" class="axis-label">{{ minRp }}</text>
        <text v-if="points.length > 1" :x="pad.left" :y="height - 10" class="axis-label">{{ points[0]?.label }}</text>
        <text v-if="points.length > 1" :x="width - pad.right" :y="height - 10" text-anchor="end" class="axis-label">{{ points.at(-1)?.label }}</text>
      </svg>
    </div>
    <StatusBox v-else type="empty" title="暂无足够的 RP 数据" message="该时间范围内没有可绘制的变化记录。" />
  </div>
</template>

<style scoped>
.trend-summary { display: flex; justify-content: flex-end; gap: 6px; font-size: 12px; }
.trend-summary b { color: var(--text-primary); }
.chart-wrap { margin-top: 8px; width: 100%; overflow: hidden; }
svg { display: block; width: 100%; min-height: 180px; }
.grid-line { stroke: rgba(255,255,255,.1); stroke-dasharray: 4 6; }
.trend-line { fill: none; stroke: var(--accent-orange); stroke-width: 3; stroke-linejoin: round; stroke-linecap: round; }
.trend-point { fill: var(--bg-card); stroke: var(--accent-orange); stroke-width: 3; }
.axis-label { fill: var(--text-secondary); font-size: 10px; font-family: var(--font-mono); }
</style>
