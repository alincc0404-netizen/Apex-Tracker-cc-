<script setup lang="ts">
import { formatDateTime } from '~/utils/format'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })

interface AdminPlayer {
  slug: string
  uid: string
  displayName: string
  platform: 'PC'
  sourceNote: 'Steam' | 'EA'
  rank: string | null
  rp: number | null
  legendKey: string | null
  isPublic: boolean
  pollingEnabled: boolean
  lastSyncedAt: string | null
  lastResult: 'pending' | 'success' | 'failed'
  dataStatus: string
  status: 'active' | 'disabled'
}

const { data, refresh } = await useFetch<{ players: AdminPlayer[] }>('/api/admin/players')
const players = computed(() => data.value?.players ?? [])

const mode = ref<'add' | 'edit'>('add')
const editingSlug = ref('')
const formOpen = ref(false)
const formBusy = ref(false)
const formError = ref('')
const deleteTarget = ref<AdminPlayer | null>(null)
const deleteConfirmation = ref('')
const deleteBusy = ref(false)
const deleteError = ref('')
const rowBusy = reactive<Record<string, string>>({})
const rowErrors = reactive<Record<string, string>>({})
const form = reactive({
  uid: '',
  displayName: '',
  sourceNote: 'Steam' as 'Steam' | 'EA',
  isPublic: false,
  pollingEnabled: true
})

function resetForm() {
  form.uid = ''
  form.displayName = ''
  form.sourceNote = 'Steam'
  form.isPublic = false
  form.pollingEnabled = true
  formError.value = ''
}

function startAdd() {
  mode.value = 'add'
  editingSlug.value = ''
  resetForm()
  formOpen.value = true
}

function startEdit(player: AdminPlayer) {
  mode.value = 'edit'
  editingSlug.value = player.slug
  form.uid = player.uid
  form.displayName = player.displayName
  form.sourceNote = player.sourceNote
  form.isPublic = player.isPublic
  form.pollingEnabled = player.pollingEnabled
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
          isPublic: form.isPublic
        }
      })
    } else {
      await $fetch(`/api/admin/players/${editingSlug.value}`, {
        method: 'PATCH',
        body: {
          displayName: form.displayName,
          sourceNote: form.sourceNote,
          isPublic: form.isPublic,
          pollingEnabled: form.pollingEnabled
        }
      })
    }
    await refresh()
    formOpen.value = false
    resetForm()
  } catch (error: any) {
    formError.value = error?.data?.message ?? '操作失败，请重试'
  } finally {
    formBusy.value = false
  }
}

async function patch(slug: string, body: Record<string, unknown>, operation: string) {
  rowBusy[slug] = operation
  delete rowErrors[slug]
  try {
    await $fetch(`/api/admin/players/${slug}`, { method: 'PATCH', body })
    await refresh()
  } catch (error: any) {
    rowErrors[slug] = error?.data?.message ?? '操作失败，已恢复服务端状态'
    await refresh()
  } finally {
    delete rowBusy[slug]
  }
}

async function syncNow(player: AdminPlayer) {
  rowBusy[player.slug] = 'sync'
  delete rowErrors[player.slug]
  try {
    await $fetch(`/api/admin/players/${player.slug}/sync`, { method: 'POST' })
    await refresh()
  } catch (error: any) {
    rowErrors[player.slug] = error?.data?.message ?? '同步失败，最近成功数据已保留'
    await refresh()
  } finally {
    delete rowBusy[player.slug]
  }
}

const togglePublic = (player: AdminPlayer) => patch(player.slug, { isPublic: !player.isPublic }, 'public')
const togglePolling = (player: AdminPlayer) => patch(player.slug, { pollingEnabled: !player.pollingEnabled }, 'polling')
const toggleStatus = (player: AdminPlayer) => patch(
  player.slug,
  { status: player.status === 'active' ? 'disabled' : 'active' },
  'status'
)

function openDelete(player: AdminPlayer) {
  deleteTarget.value = player
  deleteConfirmation.value = ''
  deleteError.value = ''
}

function closeDelete() {
  if (deleteBusy.value) return
  deleteTarget.value = null
  deleteError.value = ''
}

async function confirmDelete() {
  if (!deleteTarget.value || deleteConfirmation.value !== deleteTarget.value.displayName) return
  deleteBusy.value = true
  deleteError.value = ''
  try {
    await $fetch(`/api/admin/players/${deleteTarget.value.slug}`, {
      method: 'DELETE',
      body: { confirmDisplayName: deleteConfirmation.value }
    })
    deleteTarget.value = null
    await refresh()
  } catch (error: any) {
    deleteError.value = error?.data?.message ?? '删除失败，数据已回滚'
  } finally {
    deleteBusy.value = false
  }
}

function resultLabel(player: AdminPlayer) {
  if (player.lastResult === 'success' && player.dataStatus === 'normal') return '正常'
  if (player.lastResult === 'failed') return '同步失败'
  return player.dataStatus === 'delayed' ? '延迟' : '待同步'
}
</script>

<template>
  <div class="players-page">
    <div class="flex-between page-heading">
      <div>
        <h1 class="admin-page-title">玩家管理</h1>
        <p class="admin-page-sub">绑定、编辑、停用、同步与永久删除玩家</p>
      </div>
      <button class="btn btn-primary btn-sm" @click="formOpen ? (formOpen = false) : startAdd()">
        {{ formOpen ? '收起' : '+ 添加玩家' }}
      </button>
    </div>

    <section v-if="formOpen" class="card card-pad editor-panel">
      <div class="flex-between">
        <div>
          <h2 class="panel-title">{{ mode === 'add' ? '添加玩家' : `编辑：${form.displayName}` }}</h2>
          <p class="panel-note">段位、RP、最近英雄由同步数据提供，只读不可手填。</p>
        </div>
        <span v-if="mode === 'edit'" class="badge">slug: {{ editingSlug }}</span>
      </div>
      <div class="form-grid">
        <div>
          <label class="field-label">UID / EA 名（必填）</label>
          <input v-model="form.uid" class="input" placeholder="UID 或 EA/Origin 名称" :disabled="mode === 'edit'" />
        </div>
        <div>
          <label class="field-label">显示名（必填）</label>
          <input v-model="form.displayName" class="input" placeholder="好友显示名" />
        </div>
        <div>
          <label class="field-label">来源</label>
          <select v-model="form.sourceNote" class="select">
            <option value="Steam">Steam</option>
            <option value="EA">EA</option>
          </select>
        </div>
        <div class="readonly-note">
          <span class="field-label">平台</span>
          <strong>PC（只读）</strong>
        </div>
      </div>
      <div v-if="mode === 'edit'" class="readonly-grid">
        <div><span>段位</span><strong>{{ players.find((p) => p.slug === editingSlug)?.rank ?? '--' }}</strong></div>
        <div><span>RP</span><strong>{{ players.find((p) => p.slug === editingSlug)?.rp ?? '--' }}</strong></div>
        <div><span>最近英雄</span><strong>{{ players.find((p) => p.slug === editingSlug)?.legendKey ?? '--' }}</strong></div>
      </div>
      <div class="switch-row">
        <label class="flex switch-label">
          <span class="switch"><input v-model="form.isPublic" type="checkbox" /><span class="slider" /></span>
          <span>前台公开</span>
        </label>
        <label class="flex switch-label">
          <span class="switch"><input v-model="form.pollingEnabled" type="checkbox" /><span class="slider" /></span>
          <span>启用轮询</span>
        </label>
      </div>
      <p v-if="formError" class="error-text">{{ formError }}</p>
      <div class="form-actions">
        <button class="btn btn-primary btn-sm" :disabled="formBusy" @click="submitForm">
          {{ formBusy ? '保存中…' : mode === 'add' ? '绑定玩家' : '保存修改' }}
        </button>
        <button class="btn btn-sm" :disabled="formBusy" @click="formOpen = false">取消</button>
      </div>
    </section>

    <div v-if="!players.length" class="card empty-panel">
      <strong>暂无玩家</strong>
      <span>添加第一个玩家后，最近同步数据会显示在这里。</span>
    </div>

    <div v-else class="card admin-table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th>玩家</th>
            <th>UID</th>
            <th>平台 / 来源</th>
            <th>段位 / RP</th>
            <th>最近英雄</th>
            <th>公开</th>
            <th>轮询</th>
            <th>同步状态</th>
            <th class="align-right">操作</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="player in players" :key="player.slug">
            <tr>
              <td>
                <strong>{{ player.displayName }}</strong>
                <span v-if="player.status === 'disabled'" class="badge badge-negative row-badge">停用</span>
              </td>
              <td class="num text-secondary">{{ player.uid }}</td>
              <td class="text-secondary">{{ player.platform }} · {{ player.sourceNote }}</td>
              <td>{{ player.rank ?? '--' }} / <span class="num">{{ player.rp ?? '--' }}</span></td>
              <td>{{ player.legendKey ?? '--' }}</td>
              <td><span class="switch"><input type="checkbox" :checked="player.isPublic" :disabled="player.status === 'disabled' || !!rowBusy[player.slug]" @change="togglePublic(player)" /><span class="slider" /></span></td>
              <td><span class="switch"><input type="checkbox" :checked="player.pollingEnabled" :disabled="player.status === 'disabled' || !!rowBusy[player.slug]" @change="togglePolling(player)" /><span class="slider" /></span></td>
              <td><span :class="['badge', player.lastResult === 'failed' ? 'badge-negative' : player.dataStatus === 'normal' ? 'badge-success' : 'badge-warn']">{{ resultLabel(player) }}</span></td>
              <td class="align-right">
                <div class="row-actions">
                  <button class="btn btn-sm" :disabled="!!rowBusy[player.slug]" @click="startEdit(player)">编辑</button>
                  <button class="btn btn-sm" :disabled="player.status === 'disabled' || !!rowBusy[player.slug]" @click="syncNow(player)">{{ rowBusy[player.slug] === 'sync' ? '同步中…' : '同步' }}</button>
                  <button class="btn btn-sm" :disabled="!!rowBusy[player.slug]" @click="toggleStatus(player)">{{ rowBusy[player.slug] === 'status' ? '处理中…' : player.status === 'active' ? '停用' : '启用' }}</button>
                  <button class="btn btn-sm btn-danger-outline" :disabled="!!rowBusy[player.slug]" @click="openDelete(player)">删除</button>
                </div>
              </td>
            </tr>
            <tr v-if="rowErrors[player.slug]" class="row-error-row">
              <td colspan="9">{{ rowErrors[player.slug] }}</td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <div v-if="deleteTarget" class="modal-backdrop" role="presentation" @click.self="closeDelete">
      <section class="delete-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title">
        <h2 id="delete-title">永久删除玩家</h2>
        <p>将删除 <strong>{{ deleteTarget.displayName }}</strong> 的绑定、快照、估算变化和关联分享卡。</p>
        <p class="danger-copy">此操作不可恢复。如只是暂时隐藏，请使用“停用”。</p>
        <label class="field-label" for="delete-confirm">请输入完整显示名确认</label>
        <input id="delete-confirm" v-model="deleteConfirmation" class="input" :placeholder="deleteTarget.displayName" />
        <p v-if="deleteError" class="error-text">{{ deleteError }}</p>
        <div class="form-actions">
          <button class="btn btn-danger" :disabled="deleteBusy || deleteConfirmation !== deleteTarget.displayName" @click="confirmDelete">{{ deleteBusy ? '删除中…' : '永久删除' }}</button>
          <button class="btn btn-sm" :disabled="deleteBusy" @click="closeDelete">取消</button>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.page-heading { margin-bottom: 18px; }
.editor-panel { margin-bottom: 18px; }
.panel-title { margin: 0 0 6px; font-size: 16px; }
.panel-note, .readonly-note, .empty-panel span { color: var(--text-secondary); font-size: 13px; }
.form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; margin-top: 16px; }
.readonly-note { display: flex; flex-direction: column; justify-content: center; gap: 6px; }
.readonly-note strong { color: var(--text-primary); }
.readonly-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 14px; }
.readonly-grid div { display: flex; flex-direction: column; gap: 4px; padding: 10px; border: 1px solid var(--border); background: var(--bg-page); }
.readonly-grid span { color: var(--text-secondary); font-size: 12px; }
.switch-row { display: flex; gap: 20px; margin-top: 14px; }
.switch-label { gap: 8px; cursor: pointer; font-size: 13px; }
.form-actions { display: flex; gap: 10px; margin-top: 16px; }
.error-text { color: var(--negative); font-size: 13px; margin: 12px 0 0; }
.empty-panel { display: flex; flex-direction: column; gap: 6px; padding: 28px; }
.align-right { text-align: right; }
.row-badge { margin-left: 6px; }
.row-error-row td { color: var(--negative); background: color-mix(in srgb, var(--negative) 8%, transparent); font-size: 13px; }
.btn-danger-outline { color: var(--negative); border-color: color-mix(in srgb, var(--negative) 55%, var(--border)); }
.modal-backdrop { position: fixed; inset: 0; z-index: 30; display: grid; place-items: center; padding: 20px; background: rgb(0 0 0 / 72%); }
.delete-dialog { width: min(100%, 480px); padding: 24px; border: 1px solid var(--border); background: var(--bg-card); box-shadow: 0 20px 70px rgb(0 0 0 / 45%); }
.delete-dialog h2 { margin: 0 0 12px; font-size: 20px; }
.delete-dialog p { color: var(--text-secondary); line-height: 1.6; }
.danger-copy { color: var(--negative) !important; }
@media (max-width: 959px) {
  .admin-table-wrap { overflow-x: auto; }
  .admin-table { min-width: 960px; }
}
@media (max-width: 600px) {
  .readonly-grid { grid-template-columns: 1fr; }
  .switch-row { flex-direction: column; gap: 10px; }
  .modal-backdrop { align-items: end; padding: 0; }
  .delete-dialog { width: 100%; }
}
</style>
