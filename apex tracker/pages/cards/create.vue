<script setup lang="ts">
import type { CardPreview, CardTemplate, PublicPlayer } from '~/types/api'
import { todayStr } from '~/utils/format'

const route = useRoute()

const { data: playersData } = await useFetch<{ players: PublicPlayer[] }>('/api/public/players')
const { data: templatesData } = await useFetch<{ templates: CardTemplate[] }>(
  '/api/public/card-templates'
)

const players = computed(() => playersData.value?.players ?? [])
const templates = computed(() => templatesData.value?.templates ?? [])

const slug = ref<string>(String(route.query.slug ?? ''))
const rangeMode = ref<'day' | 'range'>('day')
const date = ref(todayStr())
const start = ref(todayStr())
const end = ref(todayStr())
const templateId = ref('')

const preview = ref<CardPreview | null>(null)
const previewError = ref('')
const previewLoading = ref(false)
const generating = ref(false)

const selectedTemplate = computed(
  () =>
    templates.value.find((t) => t.id === templateId.value) ??
    templates.value.find((t) => t.isDefault) ??
    templates.value[0] ??
    null
)

// 未指定玩家时默认选第一个
if (!slug.value) {
  watchEffect(() => {
    if (!slug.value && players.value.length) slug.value = players.value[0].slug
  })
}

function buildRange() {
  return rangeMode.value === 'day'
    ? { type: 'day', date: date.value }
    : { type: 'range', start: start.value, end: end.value }
}

async function loadPreview() {
  if (!slug.value) {
    preview.value = null
    previewError.value = ''
    return
  }
  previewLoading.value = true
  previewError.value = ''
  try {
    preview.value = await $fetch<CardPreview>('/api/public/cards/preview', {
      method: 'POST',
      body: { slug: slug.value, range: buildRange() }
    })
  } catch (err: any) {
    preview.value = null
    previewError.value = err?.data?.message ?? '预览失败，请稍后重试'
  } finally {
    previewLoading.value = false
  }
}

watch([slug, rangeMode, date, start, end], loadPreview, { immediate: true })

async function generate() {
  if (!preview.value) return
  generating.value = true
  previewError.value = ''
  try {
    const res = await $fetch<{ shareId: string }>('/api/public/cards', {
      method: 'POST',
      body: {
        slug: slug.value,
        range: buildRange(),
        templateId: selectedTemplate.value?.id
      }
    })
    await navigateTo(`/cards/${res.shareId}`)
  } catch (err: any) {
    previewError.value = err?.data?.message ?? '生成失败，请稍后重试'
  } finally {
    generating.value = false
  }
}
</script>

<template>
  <div>
    <h1 class="page-title">战绩卡片生成器</h1>
    <p class="text-secondary page-sub">
      选择玩家与日期范围，套用模板生成可保存、可分享的战绩总结卡。
    </p>

    <div class="generator-grid">
      <!-- 左侧配置 -->
      <div class="config">
        <section class="card card-pad">
          <div class="step-label">1 · 选择玩家</div>
          <select v-model="slug" class="select" style="width: 100%">
            <option v-for="p in players" :key="p.slug" :value="p.slug">{{ p.displayName }}</option>
          </select>
        </section>

        <section class="card card-pad">
          <div class="step-label">2 · 选择日期</div>
          <div class="seg">
            <button
              class="seg-btn"
              :class="{ on: rangeMode === 'day' }"
              @click="rangeMode = 'day'"
            >
              某一天
            </button>
            <button
              class="seg-btn"
              :class="{ on: rangeMode === 'range' }"
              @click="rangeMode = 'range'"
            >
              日期范围
            </button>
          </div>
          <div v-if="rangeMode === 'day'" class="field-row">
            <div>
              <span class="field-label">日期</span>
              <input v-model="date" type="date" class="input" />
            </div>
          </div>
          <div v-else class="field-row">
            <div>
              <span class="field-label">开始</span>
              <input v-model="start" type="date" class="input" />
            </div>
            <div>
              <span class="field-label">结束</span>
              <input v-model="end" type="date" class="input" />
            </div>
          </div>
        </section>

        <section class="card card-pad">
          <div class="step-label">3 · 选择模板</div>
          <div class="tpl-grid">
            <button
              v-for="t in templates"
              :key="t.id"
              class="tpl-btn"
              :class="{ on: selectedTemplate?.id === t.id }"
              @click="templateId = t.id"
            >
              <b>{{ t.name }}</b>
              <span class="text-secondary" style="font-size: 11px">
                {{ t.layoutPreset }} · {{ t.aspectRatio }}
              </span>
            </button>
          </div>
        </section>

        <!-- 预览状态 -->
        <div v-if="previewLoading" class="state-box">
          <StatusBox type="loading" message="正在计算数据摘要…" />
        </div>
        <div v-else-if="previewError" class="state-box" style="border-color: rgba(255,92,98,.4)">
          <p style="color: var(--negative)">{{ previewError }}</p>
          <p class="text-secondary" style="font-size: 12px">请更换日期范围后再试</p>
        </div>
        <div v-else-if="preview" class="summary-box card card-pad">
          <div class="step-label">数据摘要</div>
          <div class="summary-row">
            <span class="text-secondary">日期</span>
            <b>{{ preview.range.startLabel === preview.range.endLabel ? preview.range.startLabel : `${preview.range.startLabel} ~ ${preview.range.endLabel}` }}</b>
          </div>
          <div class="summary-row">
            <span class="text-secondary">RP</span>
            <b>
              <ValueText :value="preview.summary.startRp" /> → <ValueText :value="preview.summary.endRp" />
            </b>
          </div>
          <div class="summary-row">
            <span class="text-secondary">RP 变化</span>
            <b><RpDelta :value="preview.summary.rpDelta" /></b>
          </div>
          <div class="summary-row">
            <span class="text-secondary">总击杀</span>
            <b><ValueText :value="preview.summary.totalKills" /></b>
          </div>
          <div class="summary-row">
            <span class="text-secondary">总伤害</span>
            <b><ValueText :value="preview.summary.totalDamage" /></b>
          </div>
          <div class="summary-row">
            <span class="text-secondary">使用英雄</span>
            <b>{{ preview.summary.legends.map((l) => l.nameZh).join('、') || '未知' }}</b>
          </div>
          <div class="summary-row">
            <span class="text-secondary">估算记录</span>
            <b>{{ preview.summary.changeCount }} 条</b>
          </div>
          <button class="btn btn-primary" style="width: 100%; margin-top: 14px" :disabled="generating" @click="generate">
            {{ generating ? '生成中…' : '生成卡片并分享' }}
          </button>
        </div>
      </div>

      <!-- 右侧预览 -->
      <div class="preview-col">
        <div class="preview-wrap">
          <CardVisual
            v-if="preview && selectedTemplate"
            :player="preview.player"
            :range="preview.range"
            :summary="preview.summary"
            :template="selectedTemplate"
          />
          <div v-else class="state-box" style="height: 100%">
            <p class="text-secondary">选择玩家与日期后，这里会显示实时预览</p>
          </div>
        </div>
        <p class="text-secondary" style="font-size: 11px; text-align: center">
          生成尺寸 {{ selectedTemplate?.aspectRatio === '9:16' ? '1080×1920' : '1080×1350' }} · 历史卡片保存生成时快照，模板修改不影响
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page-title { margin: 0 0 6px; }
.page-sub { margin: 0 0 22px; font-size: 13px; }

.generator-grid {
  display: grid;
  grid-template-columns: 460px 1fr;
  gap: 24px;
  align-items: start;
}
.config { display: flex; flex-direction: column; gap: 16px; }
.step-label { font-size: 12px; color: var(--text-secondary); margin-bottom: 10px; font-weight: 600; }

.seg { display: flex; gap: 8px; margin-bottom: 12px; }
.seg-btn {
  flex: 1;
  min-height: 44px;
  border: 1px solid var(--border-subtle);
  background: transparent;
  color: var(--text-secondary);
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-family: var(--font-sans);
  font-size: 14px;
}
.seg-btn.on { background: var(--bg-raised); color: var(--text-primary); border-color: var(--accent-orange); }

.field-row { display: flex; gap: 12px; }
.field-row > div { flex: 1; }

.tpl-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.tpl-btn {
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: flex-start;
  padding: 12px;
  min-height: 64px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-card);
  color: var(--text-primary);
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-family: var(--font-sans);
  font-size: 14px;
  text-align: left;
}
.tpl-btn.on { border-color: var(--accent-orange); background: var(--bg-raised); }

.summary-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: 5px 0;
  font-size: 13px;
  border-bottom: 1px dashed var(--border-subtle);
}
.summary-row:last-of-type { border-bottom: none; }

.preview-col { position: sticky; top: calc(var(--header-h) + 20px); }
.preview-wrap {
  max-width: 460px;
  margin: 0 auto;
  background: var(--bg-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius);
  padding: 14px;
}
.preview-wrap .card-visual { border-radius: 8px; }

@media (max-width: 1000px) {
  .generator-grid { grid-template-columns: 1fr; }
  .preview-col { position: static; order: 2; }
}
</style>
