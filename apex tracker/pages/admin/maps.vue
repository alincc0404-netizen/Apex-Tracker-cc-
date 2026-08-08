<script setup lang="ts">
import { formatDateTime } from '~/utils/format'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })

interface MapAsset {
  key: string
  providerAliases: string[]
  pageTitle: string | null
  officialZhCnName: string | null
  fallbackName: string | null
  imagePath: string | null
  updatedAt: string
}

const { data, status } = await useFetch<{ maps: MapAsset[] }>('/api/admin/maps')
const maps = computed(() => data.value?.maps ?? [])
</script>

<template>
  <div>
    <h1 class="admin-page-title">地图资源</h1>
    <p class="admin-page-sub">由种子数据导入的只读列表；新增/改图通过更新 seed/maps.json 后重跑 npm run seed</p>

    <StatusBox v-if="status === 'pending'" type="loading" message="正在加载…" />
    <div v-else class="card admin-table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th>内部键</th>
            <th>中文名</th>
            <th>兜底名</th>
            <th>维基页标题</th>
            <th>Provider 别名</th>
            <th>图片</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="m in maps" :key="m.key">
            <td class="num">{{ m.key }}</td>
            <td>{{ m.officialZhCnName || '—' }}</td>
            <td class="text-secondary">{{ m.fallbackName || '—' }}</td>
            <td class="text-secondary">{{ m.pageTitle || '—' }}</td>
            <td>
              <span v-if="m.providerAliases.length" class="badge" style="margin-right: 4px" v-for="a in m.providerAliases" :key="a">{{ a }}</span>
              <span v-else class="badge badge-warn">未使用</span>
            </td>
            <td>
              <span v-if="m.imagePath" class="badge badge-success">已配置</span>
              <span v-else class="badge badge-warn">占位图</span>
            </td>
            <td class="text-secondary">{{ formatDateTime(m.updatedAt) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
