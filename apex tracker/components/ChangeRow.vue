<script setup lang="ts">
import type { PublicChange } from '~/types/api'
import { formatDateTime } from '~/utils/format'
import { getQualityLabel } from '~/utils/record-confidence'

const props = defineProps<{ change: PublicChange }>()
const qualityLabel = computed(() => getQualityLabel(props.change))
</script>

<template>
  <div class="change-row">
    <div class="change-avatar">
      <LegendPortrait :legend-key="change.legendKey" :legend-name="change.legendNameZh" ratio="1 / 1" />
    </div>
    <div class="change-meta">
      <div class="change-title">
        <span>{{ change.legendNameZh }}</span>
        <span v-if="qualityLabel" class="badge badge-warn">{{ qualityLabel }}</span>
        <span class="text-secondary" style="font-size: 11px">{{ change.mode === 'Ranked' ? '排位' : '未知模式' }}</span>
      </div>
      <div class="change-stats">
        <span>击杀 <b class="num"><ValueText :value="change.killsDelta" missing="暂无数据" /></b></span>
        <span>伤害 <b class="num"><ValueText :value="change.damage" missing="暂无数据" /></b></span>
        <span>RP <b><RpDelta :value="change.rpDelta" /></b></span>
      </div>
    </div>
    <div class="change-time text-secondary">{{ formatDateTime(change.detectedAt) }}</div>
  </div>
</template>

<style scoped>
.change-time { font-size: 11px; text-align: right; white-space: nowrap; }
</style>
