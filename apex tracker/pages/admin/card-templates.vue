<script setup lang="ts">
import type { CardPreview, CardSummary, CardTemplate, PublicPlayer } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })

const { data, status, error, refresh } = await useFetch<{ templates: CardTemplate[] }>('/api/admin/card-templates')
const filterStatus = ref<'all' | 'enabled' | 'disabled'>('all')
const formOpen = ref(false)
const editingId = ref('')
const formBusy = ref(false)
const formError = ref('')
const form = reactive({ name: '', layoutPreset: 'hero-focus', aspectRatio: '4:5', primaryText: '#F5F7FA', secondaryText: '#A5AFBD', accent: '#FF3347', backgroundUrl: '' })
const { success, error: toastError } = useAdminToast()
const templates = computed(() => (data.value?.templates ?? []).filter((template) => filterStatus.value === 'all' || (template.status ?? 'enabled') === filterStatus.value))
const demoRange: CardPreview['range'] = { start: '', end: '', startLabel: '2026-08-01', endLabel: '2026-08-07', startDisplay: '2026-08-01 00:00', endDisplay: '2026-08-08 00:00' }
const demoPlayer: PublicPlayer = { slug: 'preview', displayName: 'Preview Player', platform: 'PC', sourceNote: 'Steam', rank: 'Platinum IV', rp: 7234, rpDelta: 234, legendKey: 'wraith', legendNameZh: 'Wraith', legendImage: '/assets/legends/wraith.webp', totalKills: 8231, lastSyncedAt: null, dataStatus: 'normal' }
const demoSummary: CardSummary = { startRp: 7000, endRp: 7234, rpDelta: 234, legends: [{ key: 'wraith', nameZh: 'Wraith', image: '/assets/legends/wraith.webp' }, { key: 'horizon', nameZh: 'Horizon', image: '/assets/legends/horizon.webp' }], totalKills: 12, totalDamage: 5600, changeCount: 5 }

function resetForm() { Object.assign(form, { name: '', layoutPreset: 'hero-focus', aspectRatio: '4:5', primaryText: '#F5F7FA', secondaryText: '#A5AFBD', accent: '#FF3347', backgroundUrl: '' }); formError.value = '' }
function startCreate() { editingId.value = ''; resetForm(); formOpen.value = true }
function startEdit(template: CardTemplate) { editingId.value = template.id; Object.assign(form, { name: template.name, layoutPreset: template.layoutPreset, aspectRatio: template.aspectRatio, primaryText: template.colors.primaryText ?? '#F5F7FA', secondaryText: template.colors.secondaryText ?? '#A5AFBD', accent: template.colors.accent ?? '#FF3347', backgroundUrl: template.backgroundUrl ?? '' }); formError.value = ''; formOpen.value = true }
function buildBody() { return { name: form.name, layoutPreset: form.layoutPreset, aspectRatio: form.aspectRatio, backgroundUrl: form.backgroundUrl || null, colors: { primaryText: form.primaryText, secondaryText: form.secondaryText, accent: form.accent } } }
async function submitForm() { formBusy.value = true; formError.value = ''; try { if (editingId.value) { await $fetch(`/api/admin/card-templates/${editingId.value}`, { method: 'PATCH', body: buildBody() }); success('模板已保存') } else { await $fetch('/api/admin/card-templates', { method: 'POST', body: buildBody() }); success('模板已创建') }; await refresh(); formOpen.value = false; resetForm() } catch (e: any) { formError.value = e?.data?.message ?? '保存失败'; toastError('模板未保存', formError.value) } finally { formBusy.value = false } }
async function patchTemplate(template: CardTemplate, body: Record<string, unknown>) { try { await $fetch(`/api/admin/card-templates/${template.id}`, { method: 'PATCH', body }); await refresh(); success('模板状态已更新') } catch (e: any) { toastError('模板操作失败', e?.data?.message ?? '操作失败') } }
const toggleStatus = (template: CardTemplate) => patchTemplate(template, { status: template.status === 'enabled' ? 'disabled' : 'enabled' })
const setDefault = (template: CardTemplate) => patchTemplate(template, { isDefault: true })
</script>

<template>
  <div>
    <AdminPageHeader eyebrow="SHARE SYSTEM / TEMPLATES" title="卡片模板" subtitle="管理预设布局、颜色和启用状态；本版不支持自由拖拽。">
      <template #actions><button class="btn btn-primary btn-sm" @click="startCreate">+ 新建模板</button></template>
    </AdminPageHeader>
    <StatusBox v-if="status === 'pending'" type="loading" title="正在加载模板" message="正在读取卡片模板。" />
    <StatusBox v-else-if="error" type="error" title="模板加载失败" :message="error.message"><button class="btn btn-sm" @click="refresh()">重试</button></StatusBox>
    <template v-else-if="data">
      <AdminToolbar><select v-model="filterStatus" class="select"><option value="all">全部状态</option><option value="enabled">启用</option><option value="disabled">停用</option></select><span class="toolbar-count">{{ templates.length }} 项</span></AdminToolbar>
      <StatusBox v-if="!templates.length" type="empty" title="没有匹配模板" message="新建模板或清除状态筛选。"><button class="btn btn-sm" @click="filterStatus = 'all'">显示全部</button></StatusBox>
      <div v-else class="template-grid"><article v-for="template in templates" :key="template.id" class="card template-card"><div class="template-preview"><CardVisual :player="demoPlayer" :range="demoRange" :summary="demoSummary" :template="template" /></div><div class="template-info"><div class="template-heading"><strong>{{ template.name }}</strong><div><span v-if="template.isDefault" class="badge badge-accent">默认</span><span :class="['badge', template.status === 'enabled' ? 'badge-success' : 'badge-negative']">{{ template.status === 'enabled' ? '启用' : '停用' }}</span></div></div><p class="text-secondary">{{ template.layoutPreset }} · {{ template.aspectRatio }} · 排序 {{ template.sortOrder ?? 0 }}</p><div class="row-actions"><button class="btn btn-sm" @click="startEdit(template)">编辑</button><button class="btn btn-sm" :disabled="template.isDefault" @click="setDefault(template)">设为默认</button><button class="btn btn-sm" @click="toggleStatus(template)">{{ template.status === 'enabled' ? '停用' : '启用' }}</button></div></div></article></div>
    </template>
    <AdminDrawer v-model="formOpen" :title="editingId ? '编辑模板' : '新建模板'" description="模板会用于公开战绩卡预览和导出。">
      <div class="template-form"><div><label class="field-label">模板名称</label><input v-model="form.name" class="input" placeholder="例如：赛季总结" /></div><div><label class="field-label">布局预设</label><select v-model="form.layoutPreset" class="select"><option value="hero-focus">hero-focus · 英雄主视觉</option><option value="rank-focus">rank-focus · 段位主视觉</option><option value="squad-grid">squad-grid · 阵容网格</option></select></div><div><label class="field-label">尺寸</label><select v-model="form.aspectRatio" class="select"><option value="4:5">4:5</option><option value="9:16">9:16</option></select></div><div><label class="field-label">背景 URL（可选）</label><input v-model="form.backgroundUrl" class="input" placeholder="/assets/... 或 https://..." /></div><div class="color-grid"><div><label class="field-label">主文字</label><input v-model="form.primaryText" type="color" class="color-input" /></div><div><label class="field-label">次文字</label><input v-model="form.secondaryText" type="color" class="color-input" /></div><div><label class="field-label">强调色</label><input v-model="form.accent" type="color" class="color-input" /></div></div><p v-if="formError" class="error-text">{{ formError }}</p></div>
      <template #footer><button class="btn btn-primary btn-sm" :disabled="formBusy" @click="submitForm">{{ formBusy ? '保存中…' : '保存模板' }}</button><button class="btn btn-sm" :disabled="formBusy" @click="formOpen = false">取消</button></template>
    </AdminDrawer>
  </div>
</template>

<style scoped>
.toolbar-count { margin-left: auto; color: var(--text-secondary); font-size: 12px; }.template-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }.template-card { min-width: 0; }.template-preview { padding: 14px; background: var(--bg-page); border-bottom: 1px solid var(--border-subtle); }.template-preview :deep(.card-visual) { border-radius: var(--radius); }.template-info { padding: 16px; }.template-heading { display: flex; align-items: start; justify-content: space-between; gap: 8px; }.template-heading > div { display: flex; gap: 5px; flex-wrap: wrap; justify-content: end; }.template-info p { margin: 8px 0 12px; font-size: 12px; }.template-form { display: grid; gap: 16px; }.color-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }.color-input { width: 100%; height: 44px; padding: 4px; border: 1px solid var(--border-subtle); background: var(--bg-card); cursor: pointer; }.error-text { color: var(--negative); font-size: 13px; }
@media (max-width: 1100px) { .template-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 600px) { .template-grid { grid-template-columns: 1fr; }.color-grid { grid-template-columns: 1fr; } }
</style>
