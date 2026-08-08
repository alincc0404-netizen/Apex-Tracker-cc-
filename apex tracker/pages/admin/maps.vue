<script setup lang="ts">
import { formatDateTime } from '~/utils/format'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })
interface MapAsset { key: string; providerAliases: string[]; pageTitle: string | null; officialZhCnName: string | null; fallbackName: string | null; imagePath: string | null; updatedAt: string }
const { data, status, error, refresh } = await useFetch<{ maps: MapAsset[] }>('/api/admin/maps')
const search = ref('')
const missingOnly = ref(false)
const maps = computed(() => (data.value?.maps ?? []).filter((map) => {
  const query = search.value.trim().toLowerCase()
  const matches = !query || [map.key, map.pageTitle, map.officialZhCnName, map.fallbackName, ...map.providerAliases].some((value) => value?.toLowerCase().includes(query))
  return matches && (!missingOnly.value || !map.imagePath)
}))
const total = computed(() => data.value?.maps.length ?? 0)
const withImage = computed(() => data.value?.maps.filter((map) => map.imagePath).length ?? 0)
</script>

<template>
  <div>
    <AdminPageHeader eyebrow="RESOURCE AUDIT / MAPS" title="地图资源" subtitle="检查地图名称、Provider 别名与图片完整度。" />
    <StatusBox v-if="status === 'pending'" type="loading" title="正在加载地图资源" message="正在读取 seed 数据。" />
    <StatusBox v-else-if="error" type="error" title="地图资源加载失败" :message="error.message"><button class="btn btn-sm" @click="refresh()">重试</button></StatusBox>
    <template v-else-if="data">
      <div class="resource-summary"><div class="card card-pad"><span>地图总数</span><strong>{{ total }}</strong></div><div class="card card-pad"><span>已配置图片</span><strong>{{ withImage }}/{{ total }}</strong></div><div class="card card-pad"><span>缺图</span><strong :class="{ 'text-negative': total - withImage > 0 }">{{ total - withImage }}</strong></div></div>
      <AdminToolbar><input v-model="search" class="input" type="search" placeholder="搜索地图名、内部键或 Provider 别名" /><label class="toolbar-check"><input v-model="missingOnly" type="checkbox" />只看缺图</label><span class="toolbar-count">{{ maps.length }} 项</span></AdminToolbar>
      <StatusBox v-if="!maps.length" type="empty" :title="search || missingOnly ? '没有匹配资源' : '暂无地图资源'" message="尝试清除筛选或检查 seed 数据。" />
      <AdminDataTable v-else class="admin-desktop-only"><thead><tr><th>预览</th><th>名称</th><th>内部键</th><th>Provider 别名</th><th>图片</th><th>更新时间</th></tr></thead><tbody><tr v-for="map in maps" :key="map.key"><td class="resource-thumb"><AssetImage :src="map.imagePath" :alt="map.officialZhCnName || map.fallbackName || map.key" ratio="16 / 9" /></td><td><strong>{{ map.officialZhCnName || map.pageTitle || map.fallbackName || '--' }}</strong><div class="text-secondary">{{ map.pageTitle || map.fallbackName || '--' }}</div></td><td class="num">{{ map.key }}</td><td><span v-for="alias in map.providerAliases" :key="alias" class="badge alias-badge">{{ alias }}</span><span v-if="!map.providerAliases.length" class="badge badge-warn">未配置</span></td><td><span :class="['badge', map.imagePath ? 'badge-success' : 'badge-warn']">{{ map.imagePath ? '已配置' : '缺图' }}</span></td><td class="text-secondary">{{ formatDateTime(map.updatedAt) }}</td></tr></tbody></AdminDataTable>
      <div v-if="maps.length" class="admin-mobile-only resource-mobile-list"><AdminMobileCard v-for="map in maps" :key="map.key"><AssetImage :src="map.imagePath" :alt="map.officialZhCnName || map.key" ratio="16 / 9" /><strong>{{ map.officialZhCnName || map.pageTitle || map.fallbackName || '--' }}</strong><span class="text-secondary num">{{ map.key }}</span><div><span v-for="alias in map.providerAliases" :key="alias" class="badge alias-badge">{{ alias }}</span><span :class="['badge', map.imagePath ? 'badge-success' : 'badge-warn']">{{ map.imagePath ? '已配置' : '缺图' }}</span></div></AdminMobileCard></div>
    </template>
  </div>
</template>

<style scoped>
.resource-summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 16px; }
.resource-summary span { display: block; color: var(--text-secondary); font-size: 12px; }.resource-summary strong { display: block; margin-top: 5px; font: 700 24px var(--font-mono); }.text-negative { color: var(--negative); }
.toolbar-check { display: flex; align-items: center; gap: 7px; color: var(--text-secondary); font-size: 13px; }.toolbar-count { color: var(--text-secondary); font-size: 12px; margin-left: auto; }.alias-badge { margin: 2px 4px 2px 0; }.resource-thumb { width: 100px; }.resource-thumb :deep(.media-frame) { width: 90px; border-radius: var(--radius-sm); }.resource-mobile-list { display: grid; gap: 12px; }.resource-mobile-list :deep(.admin-mobile-card) { display: grid; gap: 8px; }.resource-mobile-list :deep(.media-frame) { border-radius: var(--radius-sm); }
@media (max-width: 600px) { .resource-summary { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }.resource-summary .card { padding: 12px; }.resource-summary strong { font-size: 18px; }.toolbar-count { margin-left: 0; } }
</style>
