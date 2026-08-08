<script setup lang="ts">
import { formatDateTime } from '~/utils/format'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })

interface LegendAsset {
  key: string
  providerAliases: string[]
  pageTitle: string | null
  officialZhCnName: string | null
  portraitPath: string | null
  updatedAt: string
}

const { data, status } = await useFetch<{ legends: LegendAsset[] }>('/api/admin/legends')
const legends = computed(() => data.value?.legends ?? [])
</script>

<template>
  <div>
    <h1 class="admin-page-title">英雄资源</h1>
    <p class="admin-page-sub">由种子数据导入的只读列表；新增/换图通过更新 seed/legends.json 后重跑 npm run seed</p>

    <StatusBox v-if="status === 'pending'" type="loading" message="正在加载…" />
    <div v-else class="card admin-table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th>内部键</th>
            <th>中文名</th>
            <th>维基页标题</th>
            <th>Provider 别名</th>
            <th>立绘</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="l in legends" :key="l.key">
            <td class="num">{{ l.key }}</td>
            <td>{{ l.officialZhCnName || '—' }}</td>
            <td class="text-secondary">{{ l.pageTitle || '—' }}</td>
            <td>
              <span v-if="l.providerAliases.length" class="badge" style="margin-right: 4px" v-for="a in l.providerAliases" :key="a">{{ a }}</span>
              <span v-else class="badge badge-warn">未使用</span>
            </td>
            <td>
              <span v-if="l.portraitPath" class="badge badge-success">已配置</span>
              <span v-else class="badge badge-warn">占位图</span>
            </td>
            <td class="text-secondary">{{ formatDateTime(l.updatedAt) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
