<script setup lang="ts">
import type { PublicChange } from '~/types/api'
import { groupChangesByDate } from '~/utils/player-stats'

defineProps<{ changes: PublicChange[] }>()
</script>

<template>
  <div class="record-timeline">
    <section v-for="group in groupChangesByDate(changes)" :key="group.key" class="record-day">
      <div class="record-day-heading">
        <h3>{{ group.label }}</h3>
        <span class="badge">{{ group.changes.length }} 条</span>
      </div>
      <div class="card record-day-list">
        <ChangeRow v-for="change in group.changes" :key="change.id" :change="change" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.record-day + .record-day { margin-top: 20px; }
.record-day-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 0 0 8px; }
.record-day-heading h3 { margin: 0; font-size: 14px; }
</style>
