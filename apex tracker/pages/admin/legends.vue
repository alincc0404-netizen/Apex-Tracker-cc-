<script setup lang="ts">
import { formatDateTime } from '~/utils/format'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })
interface LegendAsset { key: string; providerAliases: string[]; pageTitle: string | null; officialZhCnName: string | null; portraitPath: string | null; updatedAt: string }
const { data, status, error, refresh } = await useFetch<{ legends: LegendAsset[] }>('/api/admin/legends')
const search = ref('')
const missingOnly = ref(false)
const legends = computed(() => (data.value?.legends ?? []).filter((legend) => {
  const query = search.value.trim().toLowerCase()
  const matches = !query || [legend.key, legend.pageTitle, legend.officialZhCnName, ...legend.providerAliases].some((value) => value?.toLowerCase().includes(query))
  return matches && (!missingOnly.value || !legend.portraitPath)
}))
const total = computed(() => data.value?.legends.length ?? 0)
const withImage = computed(() => data.value?.legends.filter((legend) => legend.portraitPath).length ?? 0)
</script>

<template>
  <div>
    <AdminPageHeader eyebrow="RESOURCE AUDIT / LEGENDS" title="英雄资源" subtitle="检查英雄名称、别名与立绘完整度。" />
    <StatusBox v-if="status === 'pending'" type="loading" title="正在加载英雄资源" message="正在读取 seed 数据。" />
    <StatusBox v-else-if="error" type="error" title="英雄资源加载失败" :message="error.message"><button class="btn btn-sm" @click="refresh()">重试</button></StatusBox>
    <template v-else-if="data">
      <div class="resource-summary"><div class="card card-pad"><span>英雄总数</span><strong>{{ total }}</strong></div><div class="card card-pad"><span>已配置立绘</span><strong>{{ withImage }}/{{ total }}</strong></div><div class="card card-pad"><span>缺图</span><strong :class="{ 'text-negative': total - withImage > 0 }">{{ total - withImage }}</strong></div></div>
      <AdminToolbar><input v-model="search" class="input" type="search" placeholder="搜索英雄名、键或 Provider 别名" /><label class="toolbar-check"><input v-model="missingOnly" type="checkbox" />只看缺图</label><span class="toolbar-count">{{ legends.length }} 项</span></AdminToolbar>
      <StatusBox v-if="!legends.length" type="empty" :title="search || missingOnly ? '没有匹配资源' : '暂无英雄资源'" message="尝试清除筛选或检查 seed 数据。" />
      <AdminDataTable v-else class="admin-desktop-only"><thead><tr><th>预览</th><th>名称</th><th>内部键</th><th>Provider 别名</th><th>立绘</th><th>更新时间</th></tr></thead><tbody><tr v-for="legend in legends" :key="legend.key"><td class="resource-thumb legend-thumb"><AssetImage :src="legend.portraitPath" :alt="legend.officialZhCnName || legend.pageTitle || legend.key" ratio="8 / 9" /></td><td><strong>{{ legend.officialZhCnName || legend.pageTitle || '--' }}</strong><div class="text-secondary">{{ legend.pageTitle || '--' }}</div></td><td class="num">{{ legend.key }}</td><td><span v-for="alias in legend.providerAliases" :key="alias" class="badge alias-badge">{{ alias }}</span><span v-if="!legend.providerAliases.length" class="badge badge-warn">未配置</span></td><td><span :class="['badge', legend.portraitPath ? 'badge-success' : 'badge-warn']">{{ legend.portraitPath ? '已配置' : '缺图' }}</span></td><td class="text-secondary">{{ formatDateTime(legend.updatedAt) }}</td></tr></tbody></AdminDataTable>
      <div v-if="legends.length" class="admin-mobile-only resource-mobile-list"><AdminMobileCard v-for="legend in legends" :key="legend.key"><div class="legend-mobile-head"><AssetImage :src="legend.portraitPath" :alt="legend.officialZhCnName || legend.key" ratio="8 / 9" /><div><strong>{{ legend.officialZhCnName || legend.pageTitle || '--' }}</strong><span class="text-secondary num">{{ legend.key }}</span></div></div><div><span v-for="alias in legend.providerAliases" :key="alias" class="badge alias-badge">{{ alias }}</span><span :class="['badge', legend.portraitPath ? 'badge-success' : 'badge-warn']">{{ legend.portraitPath ? '已配置' : '缺图' }}</span></div></AdminMobileCard></div>
    </template>
  </div>
</template>

<style scoped>
.resource-summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 16px; }.resource-summary span { display: block; color: var(--text-secondary); font-size: 12px; }.resource-summary strong { display: block; margin-top: 5px; font: 700 24px var(--font-mono); }.text-negative { color: var(--negative); }.toolbar-check { display: flex; align-items: center; gap: 7px; color: var(--text-secondary); font-size: 13px; }.toolbar-count { color: var(--text-secondary); font-size: 12px; margin-left: auto; }.alias-badge { margin: 2px 4px 2px 0; }.resource-thumb { width: 72px; }.resource-thumb :deep(.media-frame) { width: 56px; border-radius: var(--radius-sm); }.legend-mobile-head { display: grid; grid-template-columns: 60px 1fr; align-items: center; gap: 12px; }.legend-mobile-head :deep(.media-frame) { width: 60px; border-radius: var(--radius-sm); }.resource-mobile-list { display: grid; gap: 12px; }.resource-mobile-list :deep(.admin-mobile-card) { display: grid; gap: 9px; }
@media (max-width: 600px) { .resource-summary { gap: 8px; }.resource-summary .card { padding: 12px; }.resource-summary strong { font-size: 18px; }.toolbar-count { margin-left: 0; } }
</style>
