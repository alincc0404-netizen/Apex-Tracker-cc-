<script setup lang="ts">
import { formatDateTime } from '~/utils/format'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })

interface AdminPlayer {
  slug: string
  uid: string
  displayName: string
  platform: 'PC'
  sourceNote: string
  rank: string
  rp: number
  legendKey: string
  isPublic: boolean
  pollingEnabled: boolean
  lastSyncedAt: string
  lastResult: string
  dataStatus: string
  status: 'active' | 'disabled'
}

const { data, refresh } = await useFetch<{ players: AdminPlayer[] }>('/api/admin/players')
const players = computed(() => data.value?.players ?? [])

const mode = ref<'add' | 'edit'>('add')
const editingSlug = ref('')
const form = reactive({ uid: '', displayName: '', sourceNote: 'Steam', rank: '', isPublic: false })
const formError = ref('')
const formBusy = ref(false)
const formOpen = ref(false)

function resetForm() {
  form.uid = ''
  form.displayName = ''
  form.sourceNote = 'Steam'
  form.rank = ''
  form.isPublic = false
  formError.value = ''
}

function startAdd() {
  mode.value = 'add'
  editingSlug.value = ''
  resetForm()
  formOpen.value = true
}

function startEdit(p: AdminPlayer) {
  mode.value = 'edit'
  editingSlug.value = p.slug
  form.uid = p.uid
  form.displayName = p.displayName
  form.sourceNote = p.sourceNote
  form.rank = p.rank
  form.isPublic = p.isPublic
  formError.value = ''
  formOpen.value = true
}

async function submitForm() {
  formBusy.value = true
  formError.value = ''
  try {
    if (mode.value === 'add') {
      await $fetch('/api/admin/players', {
        method: 'POST',
        body: {
          uid: form.uid,
          displayName: form.displayName,
          sourceNote: form.sourceNote,
          rank: form.rank,
          isPublic: form.isPublic
        }
      })
    } else {
      await $fetch(`/api/admin/players/${editingSlug.value}`, {
        method: 'PATCH',
        body: { action: 'edit', displayName: form.displayName, rank: form.rank }
      })
    }
    await refresh()
    startAdd()
    formOpen.value = false
  } catch (e: any) {
    formError.value = e?.data?.message ?? '操作失败，请重试'
  } finally {
    formBusy.value = false
  }
}

async function patch(slug: string, body: Record<string, unknown>) {
  try {
    await $fetch(`/api/admin/players/${slug}`, { method: 'PATCH', body })
    await refresh()
  } catch (e: any) {
    formError.value = e?.data?.message ?? '操作失败'
  }
}
const togglePublic = (p: AdminPlayer) => patch(p.slug, { isPublic: !p.isPublic })
const togglePolling = (p: AdminPlayer) => patch(p.slug, { pollingEnabled: !p.pollingEnabled })
const syncNow = (p: AdminPlayer) => patch(p.slug, { action: 'sync' })
const toggleStatus = (p: AdminPlayer) => patch(p.slug, { status: p.status === 'active' ? 'disabled' : 'active' })
</script>

<template>
  <div>
    <div class="flex-between">
      <div>
        <h1 class="admin-page-title">玩家管理</h1>
        <p class="admin-page-sub">绑定、编辑、停用与手动同步玩家</p>
      </div>
      <button class="btn btn-primary btn-sm" @click="formOpen ? (formOpen = false) : startAdd()">
        {{ formOpen ? '收起' : '+ 添加玩家' }}
      </button>
    </div>

    <!-- 添加/编辑表单 -->
    <section v-if="formOpen" class="card card-pad" style="margin-bottom: 18px">
      <h2 style="font-size: 15px; margin: 0 0 14px">
        {{ mode === 'add' ? '添加玩家' : `编辑：${form.displayName}` }}
      </h2>
      <div class="form-grid">
        <div>
          <label class="field-label">UID（必填，EA 名可自动解析）</label>
          <input v-model="form.uid" class="input" placeholder="UID 或 EA/Origin 名，如 alinccovo" :disabled="mode === 'edit'" />
        </div>
        <div>
          <label class="field-label">显示名（必填）</label>
          <input v-model="form.displayName" class="input" placeholder="好友显示名" />
        </div>
        <div>
          <label class="field-label">来源备注</label>
          <select v-model="form.sourceNote" class="select">
            <option value="Steam">Steam</option>
            <option value="EA">EA</option>
          </select>
        </div>
        <div>
          <label class="field-label">段位</label>
          <input v-model="form.rank" class="input" placeholder="如 白金4" />
        </div>
      </div>
      <label class="flex" style="margin-top: 12px; cursor: pointer">
        <span class="switch">
          <input v-model="form.isPublic" type="checkbox" />
          <span class="slider" />
        </span>
        <span style="font-size: 13px">在前台公开展示</span>
      </label>

      <p v-if="formError" style="color: var(--negative); font-size: 13px; margin: 12px 0 0">
        {{ formError }}
      </p>

      <div style="margin-top: 16px; display: flex; gap: 10px">
        <button class="btn btn-primary btn-sm" :disabled="formBusy" @click="submitForm">
          {{ formBusy ? '保存中…' : mode === 'add' ? '绑定玩家' : '保存修改' }}
        </button>
        <button class="btn btn-sm" @click="formOpen = false">取消</button>
      </div>
    </section>

    <!-- 玩家表格 -->
    <div class="card admin-table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th>显示名</th>
            <th>UID</th>
            <th>平台/来源</th>
            <th>段位 / RP</th>
            <th>公开</th>
            <th>轮询</th>
            <th>最近同步</th>
            <th>状态</th>
            <th style="text-align: right">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in players" :key="p.slug">
            <td>
              {{ p.displayName }}
              <span v-if="p.status === 'disabled'" class="badge badge-negative" style="margin-left: 6px">停用</span>
            </td>
            <td class="num text-secondary">{{ p.uid }}</td>
            <td class="text-secondary">PC · {{ p.sourceNote }}</td>
            <td>{{ p.rank || '—' }} / <span class="num">{{ p.rp != null ? p.rp : '—' }}</span></td>
            <td>
              <span class="switch">
                <input type="checkbox" :checked="p.isPublic" :disabled="p.status === 'disabled'" @change="togglePublic(p)" />
                <span class="slider" />
              </span>
            </td>
            <td>
              <span class="switch">
                <input type="checkbox" :checked="p.pollingEnabled" :disabled="p.status === 'disabled'" @change="togglePolling(p)" />
                <span class="slider" />
              </span>
            </td>
            <td class="text-secondary">{{ p.lastSyncedAt ? formatDateTime(p.lastSyncedAt) : '—' }}</td>
            <td>
              <span :class="['badge', p.dataStatus === 'normal' ? 'badge-success' : 'badge-warn']">
                {{ p.lastResult === 'success' ? '正常' : '延迟' }}
              </span>
            </td>
            <td>
              <div class="row-actions">
                <button class="btn btn-sm" @click="startEdit(p)">编辑</button>
                <button class="btn btn-sm" :disabled="p.status === 'disabled'" @click="syncNow(p)">同步</button>
                <button class="btn btn-sm" @click="toggleStatus(p)">
                  {{ p.status === 'active' ? '停用' : '启用' }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 14px;
}
</style>
