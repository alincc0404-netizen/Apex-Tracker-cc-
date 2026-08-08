<script setup lang="ts">
withDefaults(defineProps<{
  label: string
  value: string | number
  hint?: string
  tone?: 'default' | 'positive' | 'negative' | 'muted'
}>(), { tone: 'default' })
</script>

<template>
  <div class="stat-tile card">
    <span class="stat-tile-label">{{ label }}</span>
    <strong :class="['stat-tile-value', `tone-${tone}`]">{{ value }}</strong>
    <span v-if="hint" class="stat-tile-hint text-secondary">{{ hint }}</span>
  </div>
</template>

<style scoped>
.stat-tile { padding: 16px; min-width: 0; }
.stat-tile-label, .stat-tile-hint { display: block; font-size: 11px; }
.stat-tile-label { color: var(--text-secondary); }
.stat-tile-value { display: block; margin-top: 6px; font-family: var(--font-mono); font-size: clamp(18px, 3vw, 26px); }
.stat-tile-hint { margin-top: 4px; line-height: 1.4; }
.tone-positive { color: var(--success); }
.tone-negative { color: var(--negative); }
.tone-muted { color: var(--text-secondary); }
</style>
