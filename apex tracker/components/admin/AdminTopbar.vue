<script setup lang="ts">
defineProps<{ open: boolean }>()
const emit = defineEmits<{ toggle: [] }>()
</script>

<template>
  <header class="admin-topbar">
    <button class="admin-icon-button" type="button" :aria-label="open ? '关闭管理菜单' : '打开管理菜单'" @click="emit('toggle')">
      <span aria-hidden="true">{{ open ? '×' : '☰' }}</span>
    </button>
    <div class="admin-topbar-brand">
      <span class="admin-mark" aria-hidden="true">AT</span>
      <span>ApexTracker <small>ADMIN</small></span>
    </div>
    <span class="admin-topbar-status"><i />LOCAL CONTROL</span>
  </header>
</template>
