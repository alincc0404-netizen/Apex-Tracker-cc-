<script setup lang="ts">
import { formatDateTime } from '~/utils/format'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })

interface AdminPlayer { slug: string; uid: string; displayName: string; platform: 'PC'; sourceNote: 'Steam' | 'EA'; rank: string | null; rp: number | null; legendKey: string | null; isPublic: boolean; pollingEnabled: boolean; lastSyncedAt: string | null; lastResult: 'pending' | 'success' | 'failed'; dataStatus: string; status: 'active' | 'disabled' }

const { data, status, error, refresh } = await useFetch<{ players: AdminPlayer[] }>('/api/admin/players')
const players = computed(() => data.value?.players ?? [])
const search = ref('')
const statusFilter = ref<'all' | 'active' | 'disabled'>('all')
const dataFilter = ref<'all' | 'normal' | 'delayed'>('all')
const sortBy = ref<'recent' | 'name'>('recent')
const formOpen = ref(false)
const mode = ref<'add' | 'edit'>('add')
const editingSlug = ref('')
const formBusy = ref(false)
const formError = ref('')
const deleteTarget = ref<AdminPlayer | null>(null)
const deleteConfirmation = ref('')
const deleteBusy = ref(false)
const deleteError = ref('')
const rowBusy = reactive<Record<string, string>>({})
const rowErrors = reactive<Record<string, string>>({})
const form = reactive({ uid: '', displayName: '', sourceNote: 'Steam' as 'Steam' | 'EA', isPublic: false, pollingEnabled: true })
const editingPlayer = computed(() => players.value.find((player) => player.slug === editingSlug.value) ?? null)
const filteredPlayers = computed(() => {
  const query = search.value.trim().toLowerCase()
  const result = players.value.filter((player) => {
    const matchesSearch = !query || player.displayName.toLowerCase().includes(query) || player.slug.toLowerCase().includes(query) || player.uid.toLowerCase().includes(query)
    const matchesStatus = statusFilter.value === 'all' || player.status === statusFilter.value
    const matchesData = dataFilter.value === 'all' || (dataFilter.value === 'normal' ? player.dataStatus === 'normal' : player.dataStatus !== 'normal')
    return matchesSearch && matchesStatus && matchesData
  })
  return result.sort((a, b) => sortBy.value === 'name' ? a.displayName.localeCompare(b.displayName) : (b.lastSyncedAt ?? '').localeCompare(a.lastSyncedAt ?? ''))
})
const hasFilter = computed(() => !!search.value || statusFilter.value !== 'all' || dataFilter.value !== 'all')
const summary = computed(() => ({ total: players.value.length, active: players.value.filter((player) => player.status === 'active').length, public: players.value.filter((player) => player.isPublic).length, delayed: players.value.filter((player) => player.dataStatus !== 'normal').length }))
const { success, error: toastError } = useAdminToast()

function maskUid(uid: string) { return uid.length > 10 ? `${uid.slice(0, 4)}••••${uid.slice(-4)}` : uid }
function resultLabel(player: AdminPlayer) { return player.lastResult === 'failed' ? '同步失败' : player.lastResult === 'success' && player.dataStatus === 'normal' ? '正常' : player.dataStatus === 'delayed' ? '延迟' : '待同步' }
function resultClass(player: AdminPlayer) { return player.lastResult === 'failed' ? 'badge-negative' : player.dataStatus === 'normal' ? 'badge-success' : 'badge-warn' }
function clearFilters() { search.value = ''; statusFilter.value = 'all'; dataFilter.value = 'all'; sortBy.value = 'recent' }

function resetForm() { Object.assign(form, { uid: '', displayName: '', sourceNote: 'Steam', isPublic: false, pollingEnabled: true }); formError.value = '' }
function startAdd() { mode.value = 'add'; editingSlug.value = ''; resetForm(); formOpen.value = true }
function startEdit(player: AdminPlayer) { mode.value = 'edit'; editingSlug.value = player.slug; Object.assign(form, { uid: player.uid, displayName: player.displayName, sourceNote: player.sourceNote, isPublic: player.isPublic, pollingEnabled: player.pollingEnabled }); formError.value = ''; formOpen.value = true }

async function submitForm() {
  formBusy.value = true
  formError.value = ''
  try {
    if (mode.value === 'add') {
      await $fetch('/api/admin/players', { method: 'POST', body: { uid: form.uid, displayName: form.displayName, sourceNote: form.sourceNote, isPublic: form.isPublic } })
      success('玩家已绑定')
    } else {
      await $fetch(`/api/admin/players/${editingSlug.value}`, { method: 'PATCH', body: { displayName: form.displayName, sourceNote: form.sourceNote, isPublic: form.isPublic, pollingEnabled: form.pollingEnabled } })
      success('玩家资料已保存')
    }
    await refresh(); formOpen.value = false; resetForm()
  } catch (e: any) {
    formError.value = e?.data?.message ?? '保存失败，请检查输入'
    toastError('玩家资料未保存', formError.value)
  } finally { formBusy.value = false }
}

async function patch(player: AdminPlayer, body: Record<string, unknown>, operation: string) {
  rowBusy[player.slug] = operation; delete rowErrors[player.slug]
  try { await $fetch(`/api/admin/players/${player.slug}`, { method: 'PATCH', body }); await refresh(); success('玩家状态已更新') }
  catch (e: any) { rowErrors[player.slug] = e?.data?.message ?? '操作失败，状态已恢复'; toastError('操作失败', rowErrors[player.slug]); await refresh() }
  finally { delete rowBusy[player.slug] }
}

async function syncNow(player: AdminPlayer) {
  rowBusy[player.slug] = 'sync'; delete rowErrors[player.slug]
  try { await $fetch(`/api/admin/players/${player.slug}/sync`, { method: 'POST' }); await refresh(); success('同步完成') }
  catch (e: any) { rowErrors[player.slug] = e?.data?.message ?? '同步失败，最近成功数据已保留'; toastError('同步失败', rowErrors[player.slug]); await refresh() }
  finally { delete rowBusy[player.slug] }
}

const togglePublic = (player: AdminPlayer) => patch(player, { isPublic: !player.isPublic }, 'public')
const togglePolling = (player: AdminPlayer) => patch(player, { pollingEnabled: !player.pollingEnabled }, 'polling')
const toggleStatus = (player: AdminPlayer) => patch(player, { status: player.status === 'active' ? 'disabled' : 'active' }, 'status')

function openDelete(player: AdminPlayer) { deleteTarget.value = player; deleteConfirmation.value = ''; deleteError.value = '' }
function closeDelete() { if (!deleteBusy.value) { deleteTarget.value = null; deleteError.value = '' } }
async function confirmDelete() {
  if (!deleteTarget.value || deleteConfirmation.value !== deleteTarget.value.displayName) return
  deleteBusy.value = true; deleteError.value = ''
  try { await $fetch(`/api/admin/players/${deleteTarget.value.slug}`, { method: 'DELETE', body: { confirmDisplayName: deleteConfirmation.value } }); success('玩家及关联数据已删除'); deleteTarget.value = null; await refresh() }
  catch (e: any) { deleteError.value = e?.data?.message ?? '删除失败，数据已回滚'; toastError('删除失败', deleteError.value) }
  finally { deleteBusy.value = false }
}
</script>

<template>
  <div>
    <AdminPageHeader eyebrow="PLAYER OPERATIONS" title="玩家管理" subtitle="绑定、编辑、停用、同步与永久删除玩家。">
      <template #actions><button class="btn btn-primary btn-sm" @click="startAdd">+ 添加玩家</button></template>
    </AdminPageHeader>

    <StatusBox v-if="status === 'pending'" type="loading" title="正在加载玩家" message="正在读取后台玩家列表。" />
    <StatusBox v-else-if="error" type="error" title="玩家列表加载失败" :message="error.message"><button class="btn btn-sm" @click="refresh()">重试</button></StatusBox>
    <template v-else>
      <div class="player-summary-grid"><div class="card card-pad"><span>总玩家</span><strong>{{ summary.total }}</strong></div><div class="card card-pad"><span>启用</span><strong>{{ summary.active }}</strong></div><div class="card card-pad"><span>公开</span><strong>{{ summary.public }}</strong></div><div class="card card-pad"><span>同步异常</span><strong :class="{ 'text-negative': summary.delayed > 0 }">{{ summary.delayed }}</strong></div></div>
      <AdminToolbar><input v-model="search" class="input player-search" type="search" placeholder="搜索显示名、slug 或 UID" /><select v-model="statusFilter" class="select"><option value="all">全部状态</option><option value="active">启用</option><option value="disabled">停用</option></select><select v-model="dataFilter" class="select"><option value="all">全部数据</option><option value="normal">正常</option><option value="delayed">异常 / 延迟</option></select><select v-model="sortBy" class="select"><option value="recent">最近同步</option><option value="name">显示名</option></select><button class="btn btn-ghost btn-sm" :disabled="!hasFilter" @click="clearFilters">清除筛选</button><span class="toolbar-count">{{ filteredPlayers.length }} / {{ players.length }}</span></AdminToolbar>

      <StatusBox v-if="!filteredPlayers.length" type="empty" :title="hasFilter ? '没有匹配玩家' : '暂无玩家'" :message="hasFilter ? '尝试清除筛选条件。' : '点击右上角添加第一个玩家。'"><button v-if="hasFilter" class="btn btn-sm" @click="clearFilters">清除筛选</button></StatusBox>
      <AdminDataTable v-else class="admin-desktop-only"><thead><tr><th>玩家</th><th>UID</th><th>平台 / 来源</th><th>段位 / RP</th><th>最近英雄</th><th>公开</th><th>轮询</th><th>同步</th><th class="align-right">操作</th></tr></thead><tbody><template v-for="player in filteredPlayers" :key="player.slug"><tr><td><strong>{{ player.displayName }}</strong><span v-if="player.status === 'disabled'" class="badge badge-negative row-badge">停用</span></td><td class="num text-secondary" :title="player.uid">{{ maskUid(player.uid) }}</td><td class="text-secondary">{{ player.platform }} · {{ player.sourceNote }}</td><td>{{ player.rank ?? '--' }} / <span class="num">{{ player.rp ?? '--' }}</span></td><td>{{ player.legendKey ?? '--' }}</td><td><span class="switch"><input type="checkbox" :checked="player.isPublic" :disabled="player.status === 'disabled' || !!rowBusy[player.slug]" @change="togglePublic(player)" /><span class="slider" /></span></td><td><span class="switch"><input type="checkbox" :checked="player.pollingEnabled" :disabled="player.status === 'disabled' || !!rowBusy[player.slug]" @change="togglePolling(player)" /><span class="slider" /></span></td><td><span :class="['badge', resultClass(player)]">{{ resultLabel(player) }}</span></td><td class="align-right"><div class="row-actions"><button class="btn btn-sm" :disabled="!!rowBusy[player.slug]" @click="startEdit(player)">编辑</button><button class="btn btn-sm" :disabled="player.status === 'disabled' || !!rowBusy[player.slug]" @click="syncNow(player)">{{ rowBusy[player.slug] === 'sync' ? '同步中…' : '同步' }}</button><button class="btn btn-sm" :disabled="!!rowBusy[player.slug]" @click="toggleStatus(player)">{{ player.status === 'active' ? '停用' : '启用' }}</button><button class="btn btn-sm btn-danger-outline" :disabled="!!rowBusy[player.slug]" @click="openDelete(player)">删除</button></div></td></tr><tr v-if="rowErrors[player.slug]" class="row-error-row"><td colspan="9">{{ rowErrors[player.slug] }}</td></tr></template></tbody></AdminDataTable>
      <div v-if="filteredPlayers.length" class="admin-mobile-only player-mobile-list"><AdminMobileCard v-for="player in filteredPlayers" :key="player.slug"><div class="player-card-heading"><div><strong>{{ player.displayName }}</strong><span class="text-secondary num">{{ maskUid(player.uid) }}</span></div><span :class="['badge', player.status === 'disabled' ? 'badge-negative' : 'badge-success']">{{ player.status === 'disabled' ? '停用' : '启用' }}</span></div><div class="player-card-stats"><div><span>段位</span><strong>{{ player.rank ?? '--' }}</strong></div><div><span>RP</span><strong>{{ player.rp ?? '--' }}</strong></div><div><span>英雄</span><strong>{{ player.legendKey ?? '--' }}</strong></div></div><div class="player-card-meta"><span>{{ player.platform }} · {{ player.sourceNote }}</span><span :class="['badge', resultClass(player)]">{{ resultLabel(player) }}</span></div><div class="player-card-switches"><label><span class="switch"><input type="checkbox" :checked="player.isPublic" :disabled="player.status === 'disabled' || !!rowBusy[player.slug]" @change="togglePublic(player)" /><span class="slider" /></span>公开</label><label><span class="switch"><input type="checkbox" :checked="player.pollingEnabled" :disabled="player.status === 'disabled' || !!rowBusy[player.slug]" @change="togglePolling(player)" /><span class="slider" /></span>轮询</label></div><div class="row-actions player-card-actions"><button class="btn btn-sm" :disabled="!!rowBusy[player.slug]" @click="startEdit(player)">编辑</button><button class="btn btn-sm" :disabled="player.status === 'disabled' || !!rowBusy[player.slug]" @click="syncNow(player)">同步</button><button class="btn btn-sm" :disabled="!!rowBusy[player.slug]" @click="toggleStatus(player)">{{ player.status === 'active' ? '停用' : '启用' }}</button><button class="btn btn-sm btn-danger-outline" :disabled="!!rowBusy[player.slug]" @click="openDelete(player)">删除</button></div><p v-if="rowErrors[player.slug]" class="error-text">{{ rowErrors[player.slug] }}</p></AdminMobileCard></div>
    </template>

    <AdminDrawer v-model="formOpen" :title="mode === 'add' ? '添加玩家' : `编辑：${form.displayName}`" description="资料字段可编辑；段位、RP、最近英雄来自最新同步快照。">
      <div class="form-grid"><div><label class="field-label">UID / EA 名（必填）</label><input v-model="form.uid" class="input" placeholder="UID 或 EA/Origin 名称" :disabled="mode === 'edit'" /></div><div><label class="field-label">显示名（必填）</label><input v-model="form.displayName" class="input" placeholder="好友显示名" /></div><div><label class="field-label">来源</label><select v-model="form.sourceNote" class="select"><option value="Steam">Steam</option><option value="EA">EA</option></select></div><div class="readonly-note"><span class="field-label">平台</span><strong>PC（只读）</strong></div></div><div v-if="mode === 'edit' && editingPlayer" class="readonly-grid"><div><span>段位</span><strong>{{ editingPlayer.rank ?? '--' }}</strong></div><div><span>RP</span><strong>{{ editingPlayer.rp ?? '--' }}</strong></div><div><span>最近英雄</span><strong>{{ editingPlayer.legendKey ?? '--' }}</strong></div><div><span>slug</span><strong class="num">{{ editingPlayer.slug }}</strong></div></div><div class="switch-row"><label class="switch-label"><span class="switch"><input v-model="form.isPublic" type="checkbox" /><span class="slider" /></span>前台公开</label><label class="switch-label"><span class="switch"><input v-model="form.pollingEnabled" type="checkbox" /><span class="slider" /></span>启用轮询</label></div><p v-if="formError" class="error-text">{{ formError }}</p>
      <template #footer><button class="btn btn-primary btn-sm" :disabled="formBusy" @click="submitForm">{{ formBusy ? '保存中…' : mode === 'add' ? '绑定玩家' : '保存修改' }}</button><button class="btn btn-sm" :disabled="formBusy" @click="formOpen = false">取消</button></template>
    </AdminDrawer>

    <AdminDialog :model-value="!!deleteTarget" title="永久删除玩家" danger @update:model-value="closeDelete">
      <p>将删除 <strong>{{ deleteTarget?.displayName }}</strong> 的绑定、快照、估算变化和关联分享卡。</p><p class="danger-copy">此操作不可恢复。如只是暂时隐藏，请使用“停用”。</p><label class="field-label" for="delete-confirm">请输入完整显示名确认</label><input id="delete-confirm" v-model="deleteConfirmation" class="input" :placeholder="deleteTarget?.displayName" /><p v-if="deleteError" class="error-text">{{ deleteError }}</p>
      <template #footer><button class="btn btn-danger" :disabled="deleteBusy || deleteConfirmation !== deleteTarget?.displayName" @click="confirmDelete">{{ deleteBusy ? '删除中…' : '永久删除' }}</button><button class="btn btn-sm" :disabled="deleteBusy" @click="closeDelete">取消</button></template>
    </AdminDialog>
  </div>
</template>

<style scoped>
.player-summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }.player-summary-grid span { display: block; color: var(--text-secondary); font-size: 12px; }.player-summary-grid strong { display: block; margin-top: 4px; font: 700 22px var(--font-mono); }.player-search { flex: 1 1 260px; }.toolbar-count { color: var(--text-secondary); font-size: 12px; margin-left: auto; }.align-right { text-align: right; }.row-badge { margin-left: 6px; }.btn-danger-outline { color: var(--negative); border-color: color-mix(in srgb, var(--negative) 55%, var(--border)); }.row-error-row td { color: var(--negative); background: color-mix(in srgb, var(--negative) 8%, transparent); font-size: 12px; }.player-mobile-list { display: grid; gap: 12px; }.player-mobile-list :deep(.admin-mobile-card) { display: grid; gap: 12px; }.player-card-heading, .player-card-meta { display: flex; justify-content: space-between; align-items: start; gap: 12px; }.player-card-heading > div { display: grid; gap: 4px; }.player-card-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }.player-card-stats div { display: grid; gap: 3px; padding: 9px; background: var(--bg-page); }.player-card-stats span { color: var(--text-secondary); font-size: 11px; }.player-card-stats strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }.player-card-meta { color: var(--text-secondary); font-size: 12px; align-items: center; }.player-card-switches { display: flex; gap: 18px; color: var(--text-secondary); font-size: 12px; }.player-card-switches label, .switch-label { display: flex; align-items: center; gap: 7px; }.player-card-actions { justify-content: flex-start !important; }.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }.readonly-note { display: flex; flex-direction: column; justify-content: center; gap: 5px; color: var(--text-secondary); }.readonly-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 16px; }.readonly-grid div { display: grid; gap: 4px; padding: 10px; border: 1px solid var(--border); background: var(--bg-page); }.readonly-grid span { color: var(--text-secondary); font-size: 11px; }.readonly-grid strong { overflow-wrap: anywhere; }.switch-row { display: flex; gap: 18px; margin-top: 16px; }.error-text { color: var(--negative); font-size: 13px; }.danger-copy { color: var(--negative); }
@media (max-width: 600px) { .player-summary-grid { grid-template-columns: repeat(2, 1fr); }.form-grid { grid-template-columns: 1fr; }.readonly-grid { grid-template-columns: 1fr; }.switch-row { flex-direction: column; gap: 10px; } }
</style>
