<script setup lang="ts">
const route = useRoute()
const menuOpen = ref(false)

const items = [
  { to: '/admin', label: '概览' },
  { to: '/admin/players', label: '玩家管理' },
  { to: '/admin/maps', label: '地图资源' },
  { to: '/admin/legends', label: '英雄资源' },
  { to: '/admin/card-templates', label: '卡片模板' }
]

function isActive(to: string): boolean {
  if (to === '/admin') return route.path === '/admin'
  return route.path.startsWith(to)
}

async function logout() {
  await $fetch('/api/admin/auth/logout', { method: 'POST' })
  await navigateTo('/admin/login')
}
</script>

<template>
  <div class="admin-layout">
    <!-- 移动端顶栏 -->
    <div class="admin-topbar">
      <button class="burger" aria-label="打开菜单" @click="menuOpen = !menuOpen">
        {{ menuOpen ? '✕' : '☰' }}
      </button>
      <span class="admin-brand">ApexTracker 管理</span>
    </div>

    <!-- 侧边栏 -->
    <aside class="sidebar" :class="{ open: menuOpen }">
      <div class="admin-brand desktop">ApexTracker 管理</div>
      <nav class="side-nav">
        <NuxtLink
          v-for="item in items"
          :key="item.to"
          :to="item.to"
          class="side-link"
          :class="{ active: isActive(item.to) }"
          @click="menuOpen = false"
        >
          {{ item.label }}
        </NuxtLink>
      </nav>
      <div class="side-foot">
        <NuxtLink to="/" class="side-link ghost" @click="menuOpen = false">← 返回前台</NuxtLink>
        <button class="side-link ghost logout" @click="logout">退出登录</button>
      </div>
    </aside>

    <div v-if="menuOpen" class="mask" @click="menuOpen = false" />

    <!-- 主内容 -->
    <main class="admin-main">
      <div class="admin-page">
        <slot />
      </div>
    </main>
  </div>
</template>

<style scoped>
.admin-layout {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 220px 1fr;
}
.admin-brand {
  font-size: 15px;
  font-weight: 800;
  padding: 20px 18px 14px;
  letter-spacing: 0.02em;
}
.admin-brand.desktop { color: var(--text-primary); }
.admin-topbar {
  display: none;
  height: var(--header-h);
  align-items: center;
  gap: 10px;
  padding: 0 16px;
  border-bottom: 1px solid var(--border-subtle);
  position: sticky;
  top: 0;
  z-index: 40;
  background: var(--bg-page);
}

.sidebar {
  background: var(--bg-card);
  border-right: 1px solid var(--border-subtle);
  min-height: 100vh;
  position: sticky;
  top: 0;
  height: 100vh;
  display: flex;
  flex-direction: column;
}
.side-nav { flex: 1; display: flex; flex-direction: column; gap: 2px; padding: 6px 10px; }
.side-link {
  display: block;
  padding: 11px 14px;
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  font-size: 14px;
  border: none;
  background: transparent;
  text-align: left;
  cursor: pointer;
  font-family: var(--font-sans);
  width: 100%;
}
.side-link:hover { color: var(--text-primary); background: rgba(255,255,255,0.05); text-decoration: none; }
.side-link.active { color: var(--text-primary); background: rgba(227, 72, 62, 0.14); border-left: 3px solid var(--accent-red); padding-left: 11px; }
.side-link.ghost { font-size: 13px; }
.side-link.logout:hover { color: var(--negative); }
.side-foot { padding: 10px; border-top: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 2px; }

.admin-main { min-width: 0; }
.admin-page { max-width: 1200px; margin: 0 auto; padding: 28px 24px 64px; }

.burger {
  display: none;
  min-height: 36px;
  padding: 0 12px;
  background: transparent;
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
  border-radius: var(--radius-sm);
}
.mask { display: none; }

@media (max-width: 900px) {
  .admin-layout { grid-template-columns: 1fr; }
  .admin-topbar { display: flex; }
  .burger { display: inline-flex; }
  .admin-brand.desktop { display: none; }
  .sidebar {
    position: fixed;
    left: 0; top: var(--header-h);
    bottom: 0;
    width: 240px;
    z-index: 50;
    transform: translateX(-100%);
    transition: transform 0.18s ease;
    min-height: auto;
    height: auto;
  }
  .sidebar.open { transform: translateX(0); }
  .mask {
    display: block;
    position: fixed;
    inset: var(--header-h) 0 0 0;
    background: rgba(0,0,0,0.5);
    z-index: 45;
  }
  .admin-page { padding: 20px 14px 48px; }
}
</style>
