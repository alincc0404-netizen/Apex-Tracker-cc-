<script setup lang="ts">
defineProps<{
  type?: 'loading' | 'error' | 'empty' | 'stale' | 'info'
  title?: string
  message?: string
}>()
</script>

<template>
  <div class="state-box" role="status">
    <div v-if="type === 'loading'" class="spinner" />
    <h3 v-if="title">{{ title }}</h3>
    <p v-if="message">{{ message }}</p>
    <slot />
  </div>
</template>
