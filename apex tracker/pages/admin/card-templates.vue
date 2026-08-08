<script setup lang="ts">
import type { CardTemplate } from '~/types/api'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })

const { data, refresh } = await useFetch<{ templates: CardTemplate[] }>('/api/admin/card-templates')
const templates = computed(() => data.value?.templates ?? [])

// 固定演示数据预览（PRD：使用固定演示数据预览）
const demoRange = {
  start: '',
  end: '',
  startLabel: '2026-08-01',
  endLabel: '2026-08-07',
  startDisplay: '2026-08-01 00:00',
  endDisplay: '2026-08-08 00:00'
}
const demoPlayer = {
  slug: 'demo',
  displayName: '演示玩家',
  platform: 'PC' as const,
  sourceNote: 'Steam' as const,
  rank: '白金4',
  rp: 7234,
  rpDelta: 34,
  legendKey: 'wraith',
  legendNameZh: '恶灵',
  legendImage: '/assets/legends/wraith.png',
  totalKills: 8231,
  lastSyncedAt: '',
  dataStatus: 'normal' as const
}
const demoSummary = {
  startRp: 7000,
  endRp: 7234,
  rpDelta: 234,
  legends: [
    { key: 'wraith', nameZh: '恶灵', image: '/assets/legends/wraith.png' },
    { key: 'pathfinder', nameZh: '探路者', image: '/assets/legends/pathfinder.png' },
    { key: 'horizon', nameZh: '地平线', image: '/assets/legends/horizon.png' }
  ],
  totalKills: 12,
  totalDamage: 5600,
  changeCount: 5
}

/* ---------------- 表单 ---------------- */
const formOpen = ref(false)
const editingId = ref('')
const formBusy = ref(false)
const formError = ref('')
const form = reactive({
  name: '',
  layoutPreset: 'hero-focus',
  aspectRatio: '4:5',
  primaryText: '#F3F6F8',
  secondaryText: '#929DA8',
  accent: '#E3483E',
  backgroundUrl: ''
})

function startCreate() {
  editingId.value = ''
  Object.assign(form, {
    name: '', layoutPreset: 'hero-focus', aspectRatio: '4:5',
    primaryText: '#F3F6F8', secondaryText: '#929DA8', accent: '#E3483E', backgroundUrl: ''
  })
  formError.value = ''
  formOpen.value = true
}

function startEdit(t: CardTemplate) {
  editingId.value = t.id
  Object.assign(form, {
    name: t.name,
    layoutPreset: t.layoutPreset,
    aspectRatio: t.aspectRatio,
    primaryText: t.colors.primaryText ?? '#F3F6F8',
    secondaryText: t.colors.secondaryText ?? '#929DA8',
    accent: t.colors.accent ?? '#E3483E',
    backgroundUrl: t.backgroundUrl ?? ''
  })
  formError.value = ''
  formOpen.value = true
}

function buildBody() {
  return {
    name: form.name,
    layoutPreset: form.layoutPreset,
    aspectRatio: form.aspectRatio,
    backgroundUrl: form.backgroundUrl || null,
    colors: { primaryText: form.primaryText, secondaryText: form.secondaryText, accent: form.accent }
  }
}

async function submitForm() {
  formBusy.value = true
  formError.value = ''
  try {
    if (editingId.value) {
      await $fetch(`/api/admin/card-templates/${editingId.value}`, { method: 'PATCH', body: buildBody() })
    } else {
      await $fetch('/api/admin/card-templates', { method: 'POST', body: buildBody() })
    }
    await refresh()
    formOpen.value = false
  } catch (e: any) {
    formError.value = e?.data?.message ?? '保存失败'
  } finally {
    formBusy.value = false
  }
}

async function patch(id: string, body: Record<string, unknown>) {
  try {
    await $fetch(`/api/admin/card-templates/${id}`, { method: 'PATCH', body })
    await refresh()
  } catch (e: any) {
    formError.value = e?.data?.message ?? '操作失败'
  }
}
const toggleStatus = (t: CardTemplate) => patch(t.id, { status: t.status === 'enabled' ? 'disabled' : 'enabled' })
const setDefault = (t: CardTemplate) => patch(t.id, { isDefault: true })
</script>

<template>
  <div>
    <div class="flex-between">
      <div>
        <h1 class="admin-page-title">卡片模板管理</h1>
        <p class="admin-page-sub">预设布局 ＋ 背景 ＋ 文字颜色；V1 不做自由拖拽</p>
      </div>
      <button class="btn btn-primary btn-sm" @click="formOpen ? (formOpen = false) : startCreate()">
        {{ formOpen ? '收起' : '+ 新建模板' }}
      </button>
    </div>

    <p v-if="formError" style="color: var(--negative); font-size: 13px; margin-bottom: 12px">
      {{ formError }}
    </p>

    <!-- 新建/编辑表单 -->
    <section v-if="formOpen" class="card card-pad" style="margin-bottom: 22px">
      <h2 style="font-size: 15px; margin: 0 0 14px">
        {{ editingId ? '编辑模板' : '新建模板' }}
      </h2>
      <div class="form-grid">
        <div>
          <label class="field-label">模板名称</label>
          <input v-model="form.name" class="input" placeholder="如 战绩总结" />
        </div>
        <div>
          <label class="field-label">布局预设</label>
          <select v-model="form.layoutPreset" class="select">
            <option value="hero-focus">hero-focus（英雄主视觉）</option>
            <option value="rank-focus">rank-focus（排位主视觉）</option>
            <option value="squad-grid">squad-grid（阵容网格）</option>
          </select>
        </div>
        <div>
          <label class="field-label">尺寸</label>
          <select v-model="form.aspectRatio" class="select">
            <option value="4:5">4:5（1080×1350）</option>
            <option value="9:16">9:16（1080×1920）</option>
          </select>
        </div>
        <div>
          <label class="field-label">背景图 URL（可选）</label>
          <input v-model="form.backgroundUrl" class="input" placeholder="/assets/…或 https://…" />
        </div>
      </div>
      <div class="form-grid colors">
        <div>
          <label class="field-label">主文字色</label>
          <input v-model="form.primaryText" type="color" class="color-input" />
        </div>
        <div>
          <label class="field-label">次文字色</label>
          <input v-model="form.secondaryText" type="color" class="color-input" />
        </div>
        <div>
          <label class="field-label">强调色</label>
          <input v-model="form.accent" type="color" class="color-input" />
        </div>
      </div>

      <div style="margin-top: 18px; display: flex; gap: 10px">
        <button class="btn btn-primary btn-sm" :disabled="formBusy" @click="submitForm">
          {{ formBusy ? '保存中…' : '保存' }}
        </button>
        <button class="btn btn-sm" @click="formOpen = false">取消</button>
      </div>
    </section>

    <!-- 模板列表 -->
    <div v-if="templates.length" class="tpl-list">
      <div v-for="t in templates" :key="t.id" class="card tpl-card">
        <div class="tpl-preview">
          <CardVisual :player="demoPlayer" :range="demoRange" :summary="demoSummary" :template="t" />
        </div>
        <div class="tpl-info">
          <div class="tpl-name">
            <b>{{ t.name }}</b>
            <span class="badge badge-accent" v-if="t.isDefault">默认</span>
            <span class="badge" :class="t.status === 'enabled' ? 'badge-success' : ''">
              {{ t.status === 'enabled' ? '启用' : '停用' }}
            </span>
          </div>
          <div class="text-secondary" style="font-size: 11px">
            {{ t.layoutPreset }} · {{ t.aspectRatio }} · 排序 {{ t.sortOrder }}
          </div>
          <div class="row-actions" style="margin-top: 10px">
            <button class="btn btn-sm" @click="startEdit(t)">编辑</button>
            <button class="btn btn-sm" :disabled="t.isDefault" @click="setDefault(t)">设为默认</button>
            <button class="btn btn-sm" @click="toggleStatus(t)">
              {{ t.status === 'enabled' ? '停用' : '启用' }}
            </button>
          </div>
        </div>
      </div>
    </div>
    <StatusBox v-else type="empty" title="暂无模板" message="点击右上角「新建模板」创建第一个模板" />
  </div>
</template>

<style scoped>
.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 14px;
}
.form-grid.colors { margin-top: 14px; max-width: 420px; }
.color-input {
  width: 100%;
  height: 44px;
  padding: 4px;
  background: var(--bg-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  cursor: pointer;
}

.tpl-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 18px;
}
.tpl-card { display: flex; flex-direction: column; }
.tpl-preview {
  background: var(--bg-page);
  padding: 14px;
  border-bottom: 1px solid var(--border-subtle);
}
.tpl-preview .card-visual { border-radius: 8px; }
.tpl-info { padding: 14px 16px; }
.tpl-name { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
</style>
