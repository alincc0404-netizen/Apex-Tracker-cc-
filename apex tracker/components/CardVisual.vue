<script setup lang="ts">
import type { CardPreview, CardSummary, CardTemplate, PublicPlayer } from '~/types/api'

const props = defineProps<{
  player: PublicPlayer
  range: CardPreview['range']
  summary: CardSummary
  template: CardTemplate
}>()

const c = computed(() => props.template.colors)
const portrait = computed(() => props.template.aspectRatio === '9:16')
const hero = computed(() => props.summary.legends[0] ?? null)

const cardStyle = computed(() => ({
  color: c.value.primaryText,
  background: `linear-gradient(160deg, ${c.value.accent}22 0%, #17212b 45%, #0a0f16 100%)`
}))

const rangeLabel = computed(() =>
  props.range.startLabel === props.range.endLabel
    ? props.range.startLabel
    : `${props.range.startLabel} ~ ${props.range.endLabel}`
)

const fmt = (v: number | null) => (v == null ? '暂无数据' : v.toLocaleString())
const fmtRp = (v: number | null) => (v == null ? '暂无数据' : v > 0 ? `+${v}` : `${v}`)
</script>

<template>
  <div class="card-visual" :class="{ portrait }" :style="cardStyle">
    <!-- 头部 -->
    <div class="cv-header">
      <div>
        <div class="cv-brand" :style="{ color: c.secondaryText }">APEX · TRACKER</div>
        <div class="cv-player">{{ player.displayName }}</div>
        <div class="cv-rank" :style="{ color: c.secondaryText }">{{ player.rank ?? '未定级' }}</div>
      </div>
      <div class="cv-range" :style="{ color: c.secondaryText }">{{ rangeLabel }}</div>
    </div>

    <!-- 主体：按预设布局 -->
    <template v-if="template.layoutPreset === 'hero-focus'">
      <div class="cv-hero-row">
        <div class="cv-hero-img">
          <AssetImage v-if="hero" :src="hero.image" :alt="hero.nameZh" ratio="3 / 4" />
          <div v-else class="media-placeholder">未知英雄</div>
        </div>
        <div class="cv-stats">
          <div class="cv-stat">
            <div class="cv-stat-label" :style="{ color: c.secondaryText }">RP 变化</div>
            <div class="cv-stat-value cv-accent" :style="{ color: c.accent }">{{ fmtRp(summary.rpDelta) }}</div>
          </div>
          <div class="cv-stat">
            <div class="cv-stat-label" :style="{ color: c.secondaryText }">总击杀</div>
            <div class="cv-stat-value">{{ fmt(summary.totalKills) }}</div>
          </div>
          <div class="cv-stat">
            <div class="cv-stat-label" :style="{ color: c.secondaryText }">总伤害</div>
            <div class="cv-stat-value">{{ fmt(summary.totalDamage) }}</div>
          </div>
          <div class="cv-stat">
            <div class="cv-stat-label" :style="{ color: c.secondaryText }">估算记录</div>
            <div class="cv-stat-value">{{ summary.changeCount }}</div>
          </div>
        </div>
      </div>
    </template>

    <template v-else-if="template.layoutPreset === 'rank-focus'">
      <div class="cv-rank-hero">
        <div class="cv-rp-big" :style="{ color: c.accent }">{{ fmtRp(summary.rpDelta) }}</div>
        <div class="cv-rank-label" :style="{ color: c.secondaryText }">
          {{ player.rank ?? '未定级' }} · {{ player.rp != null ? player.rp.toLocaleString() : '暂无数据' }} RP
        </div>
      </div>
      <div class="cv-stats cv-stats-2x2">
        <div class="cv-stat">
          <div class="cv-stat-label" :style="{ color: c.secondaryText }">总击杀</div>
          <div class="cv-stat-value">{{ fmt(summary.totalKills) }}</div>
        </div>
        <div class="cv-stat">
          <div class="cv-stat-label" :style="{ color: c.secondaryText }">总伤害</div>
          <div class="cv-stat-value">{{ fmt(summary.totalDamage) }}</div>
        </div>
      </div>
    </template>

    <template v-else>
      <!-- squad-grid -->
      <div class="cv-squad">
        <div v-if="summary.legends.length" class="cv-squad-grid">
          <div v-for="l in summary.legends" :key="l.key ?? l.nameZh" class="cv-squad-item">
            <AssetImage :src="l.image" :alt="l.nameZh" ratio="1 / 1" />
            <span class="cv-squad-name">{{ l.nameZh }}</span>
          </div>
        </div>
        <div v-else class="media-placeholder">未知英雄</div>
      </div>
      <div class="cv-stats cv-stats-row">
        <div class="cv-stat">
          <div class="cv-stat-label" :style="{ color: c.secondaryText }">RP 变化</div>
          <div class="cv-stat-value" :style="{ color: c.accent }">{{ fmtRp(summary.rpDelta) }}</div>
        </div>
        <div class="cv-stat">
          <div class="cv-stat-label" :style="{ color: c.secondaryText }">总击杀</div>
          <div class="cv-stat-value">{{ fmt(summary.totalKills) }}</div>
        </div>
        <div class="cv-stat">
          <div class="cv-stat-label" :style="{ color: c.secondaryText }">总伤害</div>
          <div class="cv-stat-value">{{ fmt(summary.totalDamage) }}</div>
        </div>
      </div>
    </template>

    <!-- 底部 -->
    <div class="cv-footer" :style="{ color: c.secondaryText }">
      <span>ApexTracker · 数据为 API 快照差异估算，非官方单局记录</span>
    </div>
  </div>
</template>

<style scoped>
.card-visual {
  width: 100%;
  aspect-ratio: 4 / 5;
  border-radius: 14px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding: 26px 26px 18px;
  font-family: var(--font-sans);
}
.card-visual.portrait { aspect-ratio: 9 / 16; }

.cv-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}
.cv-brand { font-size: 11px; letter-spacing: 0.22em; font-weight: 700; }
.cv-player { font-size: 26px; font-weight: 800; margin-top: 4px; }
.cv-rank { font-size: 12px; margin-top: 2px; }
.cv-range { font-size: 12px; text-align: right; white-space: nowrap; }

.cv-body { flex: 1; min-height: 0; }

.cv-hero-row {
  flex: 1;
  display: grid;
  grid-template-columns: 42% 1fr;
  gap: 22px;
  align-items: stretch;
  margin-top: 18px;
  min-height: 0;
}
.cv-hero-img { border-radius: 12px; overflow: hidden; }
.cv-hero-img :deep(.media-frame) { height: 100%; }

.cv-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  align-content: center;
}
.cv-stats-2x2 { margin-top: 16px; }
.cv-stats-row { grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 16px; }
.cv-stat {
  background: rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  padding: 12px;
}
.cv-stat-label { font-size: 11px; }
.cv-stat-value { font-size: 20px; font-weight: 800; margin-top: 2px; font-family: var(--font-mono); }

.cv-rank-hero {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 12px;
}
.cv-rp-big { font-size: 72px; font-weight: 900; font-family: var(--font-mono); }
.cv-rank-label { font-size: 14px; }

.cv-squad { flex: 1; margin-top: 18px; min-height: 0; }
.cv-squad-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));
  gap: 10px;
  height: 100%;
}
.cv-squad-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.cv-squad-item :deep(.media-frame) {
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 10px;
}
.cv-squad-name { font-size: 11px; }

.cv-footer {
  margin-top: auto;
  padding-top: 12px;
  font-size: 10px;
  text-align: center;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}
</style>
