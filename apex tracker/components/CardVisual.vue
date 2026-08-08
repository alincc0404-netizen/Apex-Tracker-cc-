<script setup lang="ts">
import type { CardPreview, CardSummary, CardTemplate, PublicPlayer } from '~/types/api'
import type { CardFieldVisibility } from '~/utils/card-display'
import { buildCardDisplayModel } from '~/utils/card-display'

const props = withDefaults(defineProps<{
  player: PublicPlayer
  range: CardPreview['range']
  summary: CardSummary
  template: CardTemplate
  visibility?: Partial<CardFieldVisibility>
}>(), { visibility: () => ({}) })

const colors = computed(() => props.template.colors)
const portrait = computed(() => props.template.aspectRatio === '9:16')
const model = computed(() => buildCardDisplayModel({ player: props.player, range: props.range, summary: props.summary, template: props.template, visibility: props.visibility }))
const hero = computed(() => model.value.legends[0] ?? null)
const cardStyle = computed(() => ({ color: colors.value.primaryText, background: `linear-gradient(160deg, ${colors.value.accent}22 0%, #17212b 45%, #0a0f16 100%)` }))
</script>

<template>
  <div class="card-visual" :class="{ portrait }" :style="cardStyle">
    <div class="cv-header">
      <div>
        <div class="cv-brand" :style="{ color: colors.secondaryText }">APEX · TRACKER</div>
        <div class="cv-player">{{ model.playerName }}</div>
        <div v-if="model.visibility.rank" class="cv-rank" :style="{ color: colors.secondaryText }">{{ model.rankLabel }}</div>
      </div>
      <div class="cv-range" :style="{ color: colors.secondaryText }">{{ model.rangeLabel }}</div>
    </div>

    <template v-if="template.layoutPreset === 'hero-focus'">
      <div class="cv-hero-row">
        <div class="cv-hero-img">
          <LegendPortrait v-if="hero && model.visibility.legends" :legend-key="hero.key" :legend-name="hero.nameZh" size="full" ratio="3 / 4" />
          <div v-else class="media-placeholder">暂无英雄数据</div>
        </div>
        <div class="cv-stats">
          <div class="cv-stat"><div class="cv-stat-label" :style="{ color: colors.secondaryText }">RP 变化</div><div class="cv-stat-value cv-accent" :style="{ color: colors.accent }">{{ model.rpDeltaLabel }}</div></div>
          <div v-if="model.visibility.kills" class="cv-stat"><div class="cv-stat-label" :style="{ color: colors.secondaryText }">估算击杀</div><div class="cv-stat-value">{{ model.totalKillsLabel }}</div></div>
          <div v-if="model.visibility.damage" class="cv-stat"><div class="cv-stat-label" :style="{ color: colors.secondaryText }">估算伤害</div><div class="cv-stat-value">{{ model.totalDamageLabel }}</div></div>
          <div class="cv-stat"><div class="cv-stat-label" :style="{ color: colors.secondaryText }">变化记录</div><div class="cv-stat-value">{{ model.changeCountLabel }}</div></div>
        </div>
      </div>
    </template>

    <template v-else-if="template.layoutPreset === 'rank-focus'">
      <div class="cv-rank-hero">
        <div class="cv-rp-big" :style="{ color: colors.accent }">{{ model.rpDeltaLabel }}</div>
        <div class="cv-rank-label" :style="{ color: colors.secondaryText }">{{ model.rankLabel }} · {{ model.currentRpLabel }} RP</div>
      </div>
      <div class="cv-stats cv-stats-2x2">
        <div v-if="model.visibility.kills" class="cv-stat"><div class="cv-stat-label" :style="{ color: colors.secondaryText }">估算击杀</div><div class="cv-stat-value">{{ model.totalKillsLabel }}</div></div>
        <div v-if="model.visibility.damage" class="cv-stat"><div class="cv-stat-label" :style="{ color: colors.secondaryText }">估算伤害</div><div class="cv-stat-value">{{ model.totalDamageLabel }}</div></div>
      </div>
    </template>

    <template v-else>
      <div class="cv-squad">
        <div v-if="model.visibility.legends && model.legends.length" class="cv-squad-grid">
          <div v-for="legend in model.legends" :key="legend.key ?? legend.nameZh" class="cv-squad-item">
            <LegendPortrait :legend-key="legend.key" :legend-name="legend.nameZh" size="full" ratio="1 / 1" />
            <span class="cv-squad-name">{{ legend.nameZh }}</span>
          </div>
        </div>
        <div v-else class="media-placeholder">暂无英雄数据</div>
      </div>
      <div class="cv-stats cv-stats-row">
        <div class="cv-stat"><div class="cv-stat-label" :style="{ color: colors.secondaryText }">RP 变化</div><div class="cv-stat-value" :style="{ color: colors.accent }">{{ model.rpDeltaLabel }}</div></div>
        <div v-if="model.visibility.kills" class="cv-stat"><div class="cv-stat-label" :style="{ color: colors.secondaryText }">估算击杀</div><div class="cv-stat-value">{{ model.totalKillsLabel }}</div></div>
        <div v-if="model.visibility.damage" class="cv-stat"><div class="cv-stat-label" :style="{ color: colors.secondaryText }">估算伤害</div><div class="cv-stat-value">{{ model.totalDamageLabel }}</div></div>
      </div>
    </template>

    <div class="cv-footer" :style="{ color: colors.secondaryText }">ApexTracker · API 快照差异估算，非官方单局记录</div>
  </div>
</template>

<style scoped>
.card-visual { width: 100%; aspect-ratio: 4 / 5; border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; padding: 26px 26px 18px; font-family: var(--font-sans); }
.card-visual.portrait { aspect-ratio: 9 / 16; }
.cv-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.cv-brand { font-size: 11px; letter-spacing: .22em; font-weight: 700; }
.cv-player { font-size: clamp(20px, 3vw, 26px); font-weight: 800; margin-top: 4px; overflow-wrap: anywhere; }
.cv-rank, .cv-range { font-size: 12px; margin-top: 2px; }
.cv-range { text-align: right; white-space: nowrap; }
.cv-hero-row { flex: 1; display: grid; grid-template-columns: 42% 1fr; gap: 22px; align-items: stretch; margin-top: 18px; min-height: 0; }
.cv-hero-img { border-radius: 12px; overflow: hidden; background: rgba(0,0,0,.2); }
.cv-hero-img :deep(.media-frame) { height: 100%; }
.cv-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-content: center; }
.cv-stats-2x2 { margin-top: 16px; }
.cv-stats-row { grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 16px; }
.cv-stat { background: rgba(0,0,0,.35); border: 1px solid rgba(255,255,255,.08); border-radius: 10px; padding: 12px; min-width: 0; }
.cv-stat-label { font-size: 11px; }
.cv-stat-value { font-size: clamp(15px, 2.5vw, 20px); font-weight: 800; margin-top: 2px; font-family: var(--font-mono); overflow-wrap: anywhere; }
.cv-rank-hero { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; margin-top: 12px; }
.cv-rp-big { font-size: clamp(42px, 7vw, 72px); font-weight: 900; font-family: var(--font-mono); }
.cv-rank-label { font-size: 14px; }
.cv-squad { flex: 1; margin-top: 18px; min-height: 0; }
.cv-squad-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(72px, 1fr)); gap: 10px; height: 100%; }
.cv-squad-item { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 0; }
.cv-squad-item :deep(.media-frame) { width: 100%; aspect-ratio: 1 / 1; border-radius: 10px; }
.cv-squad-name { font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
.cv-footer { margin-top: auto; padding-top: 12px; font-size: 10px; text-align: center; border-top: 1px solid rgba(255,255,255,.08); }
</style>
