<script setup lang="ts">
import { formatDateTime } from '~/utils/format'

const route = useRoute()

interface Freshness {
  lastUpdatedAt: string
  dataFreshness: string
}
const { data: freshness } = await useFetch<Freshness>('/api/public/map-rotations', {
  pick: ['lastUpdatedAt', 'dataFreshness']
})

const menuOpen = ref(false)

const nav = [
  { to: '/', label: '首页' },
  { to: '/maps', label: '地图轮换' },
  { to: '/players', label: '玩家战绩' },
  { to: '/cards/create', label: '战绩卡片' }
]

function isActive(to: string): boolean {
  if (to === '/') return route.path === '/'
  return route.path.startsWith(to)
}
</script>

<template>
  <div class="layout">
    <header class="topnav">
      <div class="topnav-inner">
        <NuxtLink to="/" class="brand" @click="menuOpen = false">
          Apex<span class="brand-accent">Tracker</span>
        </NuxtLink>

        <nav class="nav-links">
          <NuxtLink
            v-for="item in nav"
            :key="item.to"
            :to="item.to"
            class="nav-link"
            :class="{ active: isActive(item.to) }"
          >
            {{ item.label }}
          </NuxtLink>
        </nav>

        <div class="nav-right">
          <span v-if="freshness?.lastUpdatedAt" class="data-updated" title="数据更新时间">
            <span class="dot" :class="freshness.dataFreshness === 'stale' ? 'stale' : 'ok'" />
            {{ freshness.dataFreshness === 'stale' ? '数据延迟' : '数据正常' }} · {{ formatDateTime(freshness.lastUpdatedAt) }}
          </span>
          <button
            class="btn btn-ghost burger"
            aria-label="打开菜单"
            @click="menuOpen = !menuOpen"
          >
            {{ menuOpen ? '✕' : '☰' }}
          </button>
        </div>
      </div>

      <nav v-if="menuOpen" class="nav-mobile">
        <NuxtLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="nav-mobile-link"
          :class="{ active: isActive(item.to) }"
          @click="menuOpen = false"
        >
          {{ item.label }}
        </NuxtLink>
      </nav>
    </header>

    <main class="page page-grid-bg">
      <slot />
    </main>

    <footer class="footer">
      <p>
        ApexTracker · 数据来自 API 快照差异估算，非官方单局记录。
        本项目为非官方粉丝项目，与 Electronic Arts 或 Respawn Entertainment 无隶属、赞助或认可关系。
        《Apex Legends》及相关素材的商标与版权归其各自权利人所有。
      </p>
    </footer>
  </div>
</template>

<style scoped>
.layout { min-height: 100vh; display: flex; flex-direction: column; }
.page { flex: 1; }

.topnav {
  position: sticky;
  top: 0;
  z-index: 50;
  background: rgba(9, 13, 18, 0.92);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border-subtle);
}
.topnav-inner {
  max-width: var(--apex-content-max);
  margin: 0 auto;
  height: var(--header-h);
  padding: 0 var(--apex-gutter-desktop);
  display: flex;
  align-items: center;
  gap: 24px;
}

.brand {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.02em;
  color: var(--text-primary);
  text-decoration: none;
}
.brand:hover { text-decoration: none; }
.brand-accent { color: var(--accent-red); }

.nav-links { display: flex; gap: 4px; }
.nav-link {
  color: var(--text-secondary);
  font-size: 14px;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  border-bottom: 2px solid transparent;
}
.nav-link:hover { color: var(--text-primary); text-decoration: none; }
.nav-link.active { color: var(--text-primary); border-bottom-color: var(--accent-red); }

.nav-right { margin-left: auto; display: flex; align-items: center; gap: 12px; }
.data-updated {
  font-size: 12px;
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}
.dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
.dot.ok { background: var(--success); }
.dot.stale { background: var(--accent-orange); }

.burger { display: none; min-height: 36px; padding: 0 10px; }

.nav-mobile {
  border-top: 1px solid var(--border-subtle);
  padding: 8px 16px 14px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.nav-mobile-link {
  color: var(--text-secondary);
  padding: 12px 8px;
  border-radius: var(--radius-sm);
  font-size: 15px;
}
.nav-mobile-link.active { color: var(--text-primary); background: rgba(255,255,255,0.05); }

.footer {
  border-top: 1px solid var(--border-subtle);
  padding: 18px 20px 26px;
  text-align: center;
}
.footer p { margin: 0; color: var(--text-secondary); font-size: 12px; line-height: 1.7; }

@media (max-width: 900px) {
  .nav-links { display: none; }
  .burger { display: inline-flex; }
  .data-updated { display: none; }
}
</style>
