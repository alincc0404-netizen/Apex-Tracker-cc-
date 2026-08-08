<script setup lang="ts">
import { formatDateTime } from '~/utils/format'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })

interface OverviewData {
  provider: { name: string; status: string; lastMapFetchAt: string }
  players: { total: number; public: number; polling: number; delayed: number; disabled: number }
  assets: { maps: { total: number; withImage: number }; legends: { total: number; withImage: number } }
  templates: { total: number; enabled: number }
  seed: { importedAt: string | null }
  recent: { slug: string; displayName: string; lastSyncedAt: string; lastResult: string; dataStatus: string; status: string }[]
}

const { data, status } = await useFetch<OverviewData>('/api/admin/overview')
</script>

<template>
  <div>
    <h1 class="admin-page-title">后台概览</h1>
    <p class="admin-page-sub">Provider 状态、玩家与资源统计、最近同步情况</p>

    <StatusBox v-if="status === 'pending'" type="loading" message="正在加载…" />
    <template v-else-if="data">
      <!-- Provider -->
      <section class="card card-pad" style="margin-bottom: 18px">
        <div class="flex-between">
          <div>
            <div class="text-secondary" style="font-size: 12px">数据源 Provider</div>
            <b>{{ data.provider.name }}</b>
          </div>
          <div style="text-align: right">
            <span class="badge badge-success">运行正常</span>
            <div class="text-secondary" style="font-size: 11px; margin-top: 4px">
              最近地图抓取 {{ formatDateTime(data.provider.lastMapFetchAt) }}
            </div>
          </div>
        </div>
      </section>

      <!-- 统计卡 -->
      <section class="stat-grid" style="margin-bottom: 22px">
        <div class="card card-pad stat-card">
          <div class="stat-label">玩家总数</div>
          <div class="stat-value num">{{ data.players.total }}</div>
          <div class="stat-sub">公开 {{ data.players.public }} · 轮询 {{ data.players.polling }}</div>
        </div>
        <div class="card card-pad stat-card">
          <div class="stat-label">数据异常</div>
          <div class="stat-value num">{{ data.players.delayed }}</div>
          <div class="stat-sub">同步延迟/不可用</div>
        </div>
        <div class="card card-pad stat-card">
          <div class="stat-label">已停用</div>
          <div class="stat-value num">{{ data.players.disabled }}</div>
          <div class="stat-sub">不再轮询与展示</div>
        </div>
        <div class="card card-pad stat-card">
          <div class="stat-label">地图资源</div>
          <div class="stat-value num">{{ data.assets.maps.withImage }}/{{ data.assets.maps.total }}</div>
          <div class="stat-sub">已配置图片</div>
        </div>
        <div class="card card-pad stat-card">
          <div class="stat-label">英雄资源</div>
          <div class="stat-value num">{{ data.assets.legends.withImage }}/{{ data.assets.legends.total }}</div>
          <div class="stat-sub">已配置立绘</div>
        </div>
        <div class="card card-pad stat-card">
          <div class="stat-label">卡片模板</div>
          <div class="stat-value num">{{ data.templates.enabled }}/{{ data.templates.total }}</div>
          <div class="stat-sub">已启用</div>
        </div>
      </section>

      <!-- 最近同步 -->
      <section>
        <h2 style="font-size: 15px; margin: 0 0 10px">最近同步</h2>
        <div class="card admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>玩家</th>
                <th>同步时间</th>
                <th>结果</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in data.recent" :key="p.slug">
                <td>
                  {{ p.displayName }}
                  <span v-if="p.status === 'disabled'" class="badge badge-negative" style="margin-left: 6px">已停用</span>
                </td>
                <td class="text-secondary">{{ p.lastSyncedAt ? formatDateTime(p.lastSyncedAt) : '—' }}</td>
                <td>
                  <span
                    :class="[
                      'badge',
                      p.dataStatus === 'normal' ? 'badge-success' : 'badge-warn'
                    ]"
                  >
                    {{ p.lastResult === 'success' ? '成功' : p.lastResult }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <p class="text-secondary" style="font-size: 12px; margin-top: 14px">
        种子数据导入时间：{{ data.seed.importedAt ? formatDateTime(data.seed.importedAt) : '未导入' }}
      </p>
    </template>
  </div>
</template>
