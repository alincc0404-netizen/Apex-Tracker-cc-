<script setup lang="ts">
const menuOpen = ref(false)
</script>

<template>
  <div class="admin-shell">
    <AdminTopbar :open="menuOpen" @toggle="menuOpen = !menuOpen" />
    <AdminSidebar :open="menuOpen" @close="menuOpen = false" />
    <button v-if="menuOpen" class="admin-shell-mask" type="button" aria-label="关闭管理菜单" @click="menuOpen = false" />
    <main class="admin-main">
      <div class="admin-page"><slot /></div>
    </main>
  </div>
</template>
