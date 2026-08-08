<script setup lang="ts">
const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()
const route = useRoute()

const items = [
  { to: '/admin', label: '概览', code: '01' },
  { to: '/admin/players', label: '玩家管理', code: '02' },
  { to: '/admin/maps', label: '地图资源', code: '03' },
  { to: '/admin/legends', label: '英雄资源', code: '04' },
  { to: '/admin/card-templates', label: '卡片模板', code: '05' }
]

function isActive(to: string) {
  return to === '/admin' ? route.path === '/admin' : route.path.startsWith(to)
}

async function logout() {
  await $fetch('/api/admin/auth/logout', { method: 'POST' })
  await navigateTo('/admin/login')
}
</script>

<template>
  <aside class="admin-sidebar" :class="{ 'is-open': props.open }" aria-label="后台导航">
    <div class="admin-sidebar-brand">
      <span class="admin-mark" aria-hidden="true">AT</span>
      <div><strong>ApexTracker</strong><small>CONTROL DECK</small></div>
    </div>
    <div class="admin-sidebar-label">OPERATIONS</div>
    <nav class="admin-sidebar-nav">
      <NuxtLink
        v-for="item in items"
        :key="item.to"
        :to="item.to"
        class="admin-nav-link"
        :class="{ active: isActive(item.to) }"
        @click="emit('close')"
      >
        <span class="admin-nav-code">{{ item.code }}</span>
        <span>{{ item.label }}</span>
        <span v-if="isActive(item.to)" class="admin-nav-caret" aria-hidden="true">›</span>
      </NuxtLink>
    </nav>
    <div class="admin-sidebar-footer">
      <NuxtLink to="/" class="admin-nav-link admin-nav-link-muted" @click="emit('close')">
        <span class="admin-nav-code">↗</span><span>返回前台</span>
      </NuxtLink>
      <button class="admin-nav-link admin-nav-link-muted" type="button" @click="logout">
        <span class="admin-nav-code">×</span><span>退出登录</span>
      </button>
    </div>
  </aside>
</template>
