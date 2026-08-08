<script setup lang="ts">
import type { MapMode } from '~/types/api'
import { formatDateTime } from '~/utils/format'

defineProps<{
  mode: MapMode
  large?: boolean
}>()
</script>

<template>
  <article class="card map-card" :class="{ 'map-card-large': large }">
    <div class="map-card-main">
      <AssetImage
        :src="mode.currentMap.imageUrl"
        :alt="mode.currentMap.nameZh"
        ratio="16 / 9"
      />
      <span class="map-card-countdown">
        <CountdownText :target-iso="mode.currentEndAt" />
      </span>
    </div>
    <div class="map-card-body">
      <div class="flex-between">
        <div>
          <div class="text-secondary" style="font-size: 12px">{{ mode.modeName }}</div>
          <h3 style="margin: 2px 0 0">{{ mode.currentMap.nameZh }}</h3>
        </div>
      </div>
      <div class="map-card-times">
        <div>当前：{{ formatDateTime(mode.currentStartAt) }} – {{ formatDateTime(mode.currentEndAt) }}</div>
        <div>下一张：{{ mode.nextMap.nameZh }} · {{ formatDateTime(mode.nextStartAt) }}</div>
      </div>
      <div class="map-card-next">
        <div class="map-card-next-thumb">
          <AssetImage :src="mode.nextMap.imageUrl" :alt="mode.nextMap.nameZh" ratio="16 / 9" />
        </div>
        <span class="text-secondary" style="font-size: 12px">下一张</span>
        <b>{{ mode.nextMap.nameZh }}</b>
      </div>
    </div>
  </article>
</template>

<style scoped>
.map-card-large .map-card-main { aspect-ratio: 16 / 7; }
</style>
