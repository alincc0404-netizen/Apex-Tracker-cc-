<script setup lang="ts">
import type { CardPreview, CardTemplate, PublicPlayer } from '~/types/api'
import type { CardFieldVisibility } from '~/utils/card-display'
import { defaultCardVisibility } from '~/utils/card-display'
import { downloadCardPng } from '~/utils/cardCanvas'
import { todayStr } from '~/utils/format'

const route = useRoute()
const { data: playersData } = await useFetch<{ players: PublicPlayer[] }>('/api/public/players')
const { data: templatesData } = await useFetch<{ templates: CardTemplate[] }>('/api/public/card-templates')
const players = computed(() => playersData.value?.players ?? [])
const templates = computed(() => templatesData.value?.templates ?? [])
const slug = ref(String(route.query.slug ?? ''))
const rangeMode = ref<'day' | 'range'>('day')
const date = ref(todayStr())
const start = ref(todayStr())
const end = ref(todayStr())
const templateId = ref('')
const visibility = reactive<CardFieldVisibility>({ ...defaultCardVisibility })
const preview = ref<CardPreview | null>(null)
const previewError = ref('')
const downloadError = ref('')
const previewLoading = ref(false)
const generating = ref(false)
const downloading = ref(false)
const selectedTemplate = computed(() => templates.value.find((template) => template.id === templateId.value) ?? templates.value.find((template) => template.isDefault) ?? templates.value[0] ?? null)

if (!slug.value) watchEffect(() => { if (!slug.value && players.value.length) slug.value = players.value[0]!.slug })
const buildRange = () => rangeMode.value === 'day' ? { type: 'day', date: date.value } : { type: 'range', start: start.value, end: end.value }

async function loadPreview() {
  if (!slug.value) { preview.value = null; previewError.value = ''; return }
  previewLoading.value = true
  previewError.value = ''
  try {
    preview.value = await $fetch<CardPreview>('/api/public/cards/preview', { method: 'POST', body: { slug: slug.value, range: buildRange() } })
  } catch (error: any) {
    preview.value = null
    previewError.value = error?.data?.message ?? '预览失败，请稍后重试。'
  } finally { previewLoading.value = false }
}

watch([slug, rangeMode, date, start, end], loadPreview, { immediate: true })

async function generate() {
  if (!preview.value) return
  generating.value = true
  previewError.value = ''
  try {
    const response = await $fetch<{ shareId: string }>('/api/public/cards', { method: 'POST', body: { slug: slug.value, range: buildRange(), templateId: selectedTemplate.value?.id } })
    await navigateTo(`/cards/${response.shareId}`)
  } catch (error: any) {
    previewError.value = error?.data?.message ?? '生成失败，请稍后重试。'
  } finally { generating.value = false }
}

async function downloadPreview() {
  if (!preview.value || !selectedTemplate.value) return
  downloading.value = true
  downloadError.value = ''
  try {
    await downloadCardPng({ player: preview.value.player, range: preview.value.range, summary: preview.value.summary, template: selectedTemplate.value, visibility }, `apex-tracker-${preview.value.player.slug}-${preview.value.range.startLabel}.png`)
  } catch { downloadError.value = 'PNG 生成失败，请重试。' }
  finally { downloading.value = false }
}
</script>

<template>
  <div>
    <p class="section-kicker">CARD BUILDER</p>
    <h1 class="page-title">战绩卡片生成器</h1>
    <p class="text-secondary page-sub">选择玩家、日期范围和模板，HTML 预览与 PNG 导出使用同一套展示模型。</p>

    <div class="generator-grid">
      <div class="config">
        <section class="card card-pad">
          <div class="step-label">1 · 选择玩家</div>
          <select v-model="slug" class="select full-width"><option v-for="player in players" :key="player.slug" :value="player.slug">{{ player.displayName }}</option></select>
        </section>

        <section class="card card-pad">
          <div class="step-label">2 · 选择日期</div>
          <div class="seg"><button type="button" class="seg-btn" :class="{ on: rangeMode === 'day' }" @click="rangeMode = 'day'">某一天</button><button type="button" class="seg-btn" :class="{ on: rangeMode === 'range' }" @click="rangeMode = 'range'">日期范围</button></div>
          <div v-if="rangeMode === 'day'"><label class="field-label" for="card-date">日期</label><input id="card-date" v-model="date" type="date" class="input" /></div>
          <div v-else class="field-row"><div><label class="field-label" for="card-start">开始</label><input id="card-start" v-model="start" type="date" class="input" /></div><div><label class="field-label" for="card-end">结束</label><input id="card-end" v-model="end" type="date" class="input" /></div></div>
        </section>

        <section class="card card-pad">
          <div class="step-label">3 · 选择模板</div>
          <div class="tpl-grid"><button v-for="template in templates" :key="template.id" type="button" class="tpl-btn" :class="{ on: selectedTemplate?.id === template.id }" @click="templateId = template.id"><b>{{ template.name }}</b><span class="text-secondary">{{ template.layoutPreset }} · {{ template.aspectRatio }}</span></button></div>
        </section>

        <section class="card card-pad">
          <div class="step-label">4 · 展示字段</div>
          <div class="visibility-grid">
            <label><input v-model="visibility.rank" type="checkbox" /> 段位</label>
            <label><input v-model="visibility.legends" type="checkbox" /> 英雄</label>
            <label><input v-model="visibility.kills" type="checkbox" /> 击杀</label>
            <label><input v-model="visibility.damage" type="checkbox" /> 伤害</label>
          </div>
        </section>

        <StatusBox v-if="previewLoading" type="loading" message="正在计算数据摘要" />
        <div v-else-if="previewError" class="state-box error-state"><p>{{ previewError }}</p><p class="text-secondary">更换日期范围后再试。</p></div>
        <div v-else-if="preview" class="summary-box card card-pad">
          <div class="step-label">数据摘要</div>
          <div class="summary-row"><span>日期</span><b>{{ preview.range.startLabel === preview.range.endLabel ? preview.range.startLabel : `${preview.range.startLabel} ~ ${preview.range.endLabel}` }}</b></div>
          <div class="summary-row"><span>RP</span><b><ValueText :value="preview.summary.startRp" /> → <ValueText :value="preview.summary.endRp" /></b></div>
          <div class="summary-row"><span>RP 变化</span><b><RpDelta :value="preview.summary.rpDelta" /></b></div>
          <div class="summary-row"><span>估算击杀</span><b><ValueText :value="preview.summary.totalKills" missing="暂无数据" /></b></div>
          <div class="summary-row"><span>估算伤害</span><b><ValueText :value="preview.summary.totalDamage" missing="暂无数据" /></b></div>
          <div class="summary-row"><span>使用英雄</span><b>{{ preview.summary.legends.map((legend) => legend.nameZh).join('、') || '暂无数据' }}</b></div>
          <div class="summary-row"><span>估算记录</span><b>{{ preview.summary.changeCount }} 条</b></div>
          <button class="btn btn-primary full-width action-button" :disabled="generating" @click="generate">{{ generating ? '生成中…' : '生成并分享卡片' }}</button>
        </div>
      </div>

      <div class="preview-col">
        <div class="preview-wrap">
          <CardVisual v-if="preview && selectedTemplate" :player="preview.player" :range="preview.range" :summary="preview.summary" :template="selectedTemplate" :visibility="visibility" />
          <StatusBox v-else type="info" title="等待预览" message="选择玩家与日期后，这里会显示实时卡片。" />
        </div>
        <button v-if="preview && selectedTemplate" type="button" class="btn download-button" :disabled="downloading" @click="downloadPreview">{{ downloading ? '导出中…' : '下载 PNG' }}</button>
        <p v-if="downloadError" class="error-text">{{ downloadError }}</p>
        <p class="text-secondary preview-note">生成尺寸 {{ selectedTemplate?.aspectRatio === '9:16' ? '1080×1920' : '1080×1350' }} · 预览与导出保持一致</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.section-kicker { margin: 0 0 6px; color: var(--accent-orange); font-size: 10px; letter-spacing: .16em; font-weight: 700; }
.page-title { margin: 0 0 6px; }
.page-sub { margin: 0 0 22px; font-size: 13px; }
.generator-grid { display: grid; grid-template-columns: 2fr 3fr; gap: 24px; align-items: start; }
.config { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.step-label { font-size: 12px; color: var(--text-secondary); margin-bottom: 10px; font-weight: 600; }
.full-width { width: 100%; }
.seg { display: flex; gap: 8px; margin-bottom: 12px; }
.seg-btn { flex: 1; min-height: 44px; border: 1px solid var(--border-subtle); background: transparent; color: var(--text-secondary); border-radius: var(--radius-sm); cursor: pointer; font-family: var(--font-sans); font-size: 14px; }
.seg-btn.on { background: var(--bg-raised); color: var(--text-primary); border-color: var(--accent-orange); }
.field-row { display: flex; gap: 12px; }
.field-row > div { flex: 1; min-width: 0; }
.tpl-grid, .visibility-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.tpl-btn { display: flex; flex-direction: column; gap: 2px; align-items: flex-start; padding: 12px; min-height: 64px; border: 1px solid var(--border-subtle); background: var(--bg-card); color: var(--text-primary); border-radius: var(--radius-sm); cursor: pointer; font-family: var(--font-sans); font-size: 14px; text-align: left; }
.tpl-btn.on { border-color: var(--accent-orange); background: var(--bg-raised); }
.tpl-btn span { font-size: 11px; }
.visibility-grid label { display: flex; align-items: center; gap: 8px; min-height: 36px; font-size: 13px; color: var(--text-secondary); }
.visibility-grid input { accent-color: var(--accent-orange); }
.summary-row { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 6px 0; font-size: 13px; border-bottom: 1px dashed var(--border-subtle); }
.summary-row:last-of-type { border-bottom: none; }
.action-button { margin-top: 14px; }
.error-state { border-color: rgba(255,92,98,.4); }
.error-state p:first-child, .error-text { color: var(--negative); }
.preview-col { position: sticky; top: calc(var(--header-h) + 20px); min-width: 0; }
.preview-wrap { max-width: 620px; margin: 0 auto; padding: 14px; background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius); }
.preview-wrap :deep(.card-visual) { border-radius: 8px; }
.download-button { display: flex; width: min(100%, 620px); margin: 14px auto 0; }
.preview-note, .error-text { max-width: 620px; margin: 10px auto 0; font-size: 11px; text-align: center; }
@media (max-width: 1000px) { .generator-grid { grid-template-columns: 1fr; } .preview-col { position: static; order: 2; } }
@media (max-width: 600px) { .generator-grid { gap: 16px; } .field-row { flex-direction: column; gap: 8px; } .preview-wrap { padding: 8px; } .tpl-grid { grid-template-columns: 1fr; } }
</style>
