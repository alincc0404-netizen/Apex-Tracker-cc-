<script setup lang="ts">
import { formatDateTime } from '~/utils/format'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })

interface OverviewData {
  provider: { name: string; status: string; lastMapFetchAt: string | null }
  players: { total: number; public: number; polling: number; delayed: number; disabled: number }
  assets: { maps: { total: number; withImage: number }; legends: { total: number; withImage: number } }
  templates: { total: number; enabled: number }
  seed: { importedAt: string | null }
  recent: { slug: string; displayName: string; lastSyncedAt: string | null; lastResult: string; dataStatus: string; status: string }[]
}

const { data, status, error, refresh } = await useFetch<OverviewData>('/api/admin/overview')
const refreshing = ref(false)
const { success, error: toastError } = useAdminToast()

async function refreshOverview() {
  refreshing.value = true
  try {
    await refresh()
    success('概览已刷新')
  } catch {
    toastError('概览刷新失败')
  } finally {
    refreshing.value = false
  }
}

function resultLabel(item: OverviewData['recent'][number]) {
  if (item.lastResult === 'success' && item.dataStatus === 'normal') return '正常'
  if (item.lastResult === 'failed') return '失败'
  return item.dataStatus === 'delayed' ? '延迟' : '待同步'
}
</script>

<template>
  <div>
    <AdminPageHeader eyebrow="SYSTEM OVERVIEW" title="后台概览" subtitle="Provider 状态、玩家同步与资源完整度。">
      <template #actions><button class="btn btn-sm" :disabled="refreshing" @click="refreshOverview">{{ refreshing ? '刷新中…' : '刷新数据' }}</button></template>
    </AdminPageHeader>

    <StatusBox v-if="status === 'pending'" type="loading" title="正在加载概览" message="正在读取后台状态。" />
    <StatusBox v-else-if="error" type="error" title="概览加载失败" :message="error.message" />
    <template v-else-if="data">
      <section class="card card-pad admin-provider-card">
        <div>
          <div class="admin-eyebrow">DATA PROVIDER</div>
          <h2>{{ data.provider.name }}</h2>
          <p class="text-secondary">最近地图抓取：{{ data.provider.lastMapFetchAt ? formatDateTime(data.provider.lastMapFetchAt) : '--' }}</p>
        </div>
        <span :class="['badge', data.provider.status === 'ok' ? 'badge-success' : 'badge-warn']">{{ data.provider.status === 'ok' ? '运行正常' : data.provider.status }}</span>
      </section>

      <section class="stat-grid admin-overview-stats">
        <div class="card card-pad stat-card"><div class="stat-label">玩家总数</div><div class="stat-value num">{{ data.players.total }}</div><div class="stat-sub">公开 {{ data.players.public }} · 轮询 {{ data.players.polling }}</div></div>
        <div class="card card-pad stat-card"><div class="stat-label">同步异常</div><div class="stat-value num">{{ data.players.delayed }}</div><div class="stat-sub">延迟或不可用</div></div>
        <div class="card card-pad stat-card"><div class="stat-label">已停用</div><div class="stat-value num">{{ data.players.disabled }}</div><div class="stat-sub">保留历史，不再轮询</div></div>
        <div class="card card-pad stat-card"><div class="stat-label">地图资源</div><div class="stat-value num">{{ data.assets.maps.withImage }}/{{ data.assets.maps.total }}</div><div class="stat-sub">已配置图片</div></div>
        <div class="card card-pad stat-card"><div class="stat-label">英雄资源</div><div class="stat-value num">{{ data.assets.legends.withImage }}/{{ data.assets.legends.total }}</div><div class="stat-sub">已配置立绘</div></div>
        <div class="card card-pad stat-card"><div class="stat-label">卡片模板</div><div class="stat-value num">{{ data.templates.enabled }}/{{ data.templates.total }}</div><div class="stat-sub">已启用</div></div>
      </section>

      <section class="admin-section-block">
        <div class="admin-section-heading"><div><div class="admin-eyebrow">LATEST ACTIVITY</div><h2>最近同步</h2></div><NuxtLink class="more-link" to="/admin/players">查看玩家管理 →</NuxtLink></div>
        <StatusBox v-if="!data.recent.length" type="empty" title="暂无同步记录" message="玩家完成第一次同步后会显示在这里。" />
        <AdminDataTable v-else class="admin-desktop-only">
          <thead><tr><th>玩家</th><th>同步时间</th><th>结果</th><th>数据状态</th></tr></thead>
          <tbody><tr v-for="item in data.recent" :key="item.slug"><td><strong>{{ item.displayName }}</strong><span v-if="item.status === 'disabled'" class="badge badge-negative row-badge">停用</span></td><td class="text-secondary">{{ item.lastSyncedAt ? formatDateTime(item.lastSyncedAt) : '--' }}</td><td><span :class="['badge', item.lastResult === 'failed' ? 'badge-negative' : item.dataStatus === 'normal' ? 'badge-success' : 'badge-warn']">{{ resultLabel(item) }}</span></td><td class="text-secondary">{{ item.dataStatus }}</td></tr></tbody>
        </AdminDataTable>
        <div class="admin-mobile-only admin-mobile-list"><AdminMobileCard v-for="item in data.recent" :key="item.slug"><strong>{{ item.displayName }}</strong><span class="text-secondary">{{ item.lastSyncedAt ? formatDateTime(item.lastSyncedAt) : '--' }}</span><span :class="['badge', item.lastResult === 'failed' ? 'badge-negative' : item.dataStatus === 'normal' ? 'badge-success' : 'badge-warn']">{{ resultLabel(item) }}</span></AdminMobileCard></div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.admin-provider-card { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-bottom: 16px; border-color: color-mix(in srgb, var(--apex-info) 40%, var(--apex-border)); }
.admin-provider-card h2 { margin: 0 0 5px; font: 700 20px var(--apex-font-display); }
.admin-provider-card p { margin: 0; font-size: 12px; }
.admin-overview-stats { margin-bottom: 34px; }
.admin-section-block { margin-top: 30px; }
.admin-section-heading { display: flex; justify-content: space-between; align-items: end; gap: 16px; margin-bottom: 12px; }
.admin-section-heading h2 { margin: 0; font: 700 20px var(--apex-font-display); }
.row-badge { margin-left: 6px; }
.admin-mobile-list { display: grid; gap: 10px; }
.admin-mobile-card :deep(.admin-mobile-card) { display: grid; gap: 6px; }
@media (max-width: 959px) { .admin-provider-card { align-items: flex-start; } }
@media (max-width: 600px) { .admin-provider-card { flex-direction: column; } }
</style>
