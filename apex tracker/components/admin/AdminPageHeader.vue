<script setup lang="ts">
defineProps<{ title: string; subtitle?: string; eyebrow?: string }>()
</script>

<template>
  <header class="admin-page-header">
    <div>
      <div v-if="eyebrow" class="admin-eyebrow">{{ eyebrow }}</div>
      <h1 class="admin-page-title">{{ title }}</h1>
      <p v-if="subtitle" class="admin-page-sub">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.actions" class="admin-page-header-actions"><slot name="actions" /></div>
  </header>
</template>
