<script setup lang="ts">
import type { CardPreview, CardSummary, CardTemplate, PublicPlayer } from '~/types/api'
import { downloadCardPng } from '~/utils/cardCanvas'

const route = useRoute()
const shareId = computed(() => String(route.params.shareId))

interface ShareCardResponse {
  card: {
    shareId: string
    player: PublicPlayer
    range: CardPreview['range']
    summary: CardSummary
    template: CardTemplate
    createdAt: string
  }
  timezone: string
}

const { data, error } = await useFetch<ShareCardResponse>(() => `/api/public/cards/${shareId.value}`)

const card = computed(() => data.value?.card ?? null)

const downloading = ref(false)
const downloadError = ref('')
const copied = ref(false)

async function download() {
  if (!card.value) return
  downloading.value = true
  downloadError.value = ''
  try {
    await downloadCardPng(
      {
        player: card.value.player,
        range: card.value.range,
        summary: card.value.summary,
        template: card.value.template
      },
      `apex-tracker-${card.value.player.slug}-${card.value.range.startLabel}.png`
    )
  } catch {
    downloadError.value = '图片生成失败，请重试'
  } finally {
    downloading.value = false
  }
}

async function copyLink() {
  const url = window.location.href
  try {
    await navigator.clipboard.writeText(url)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    copied.value = false
    downloadError.value = '无法复制链接，请手动复制当前地址'
  }
}

const errorMessage = computed(() => {
  const payload = error.value?.data as { message?: string } | undefined
  return payload?.message
})
</script>

<template>
  <div class="share-page">
    <StatusBox v-if="error" type="error" title="卡片不存在" :message="errorMessage" />
    <div v-else-if="card">
      <div class="share-visual">
        <CardVisual
          :player="card.player"
          :range="card.range"
          :summary="card.summary"
          :template="card.template"
        />
      </div>

      <div class="share-actions">
        <button class="btn btn-primary" :disabled="downloading" @click="download">
          {{ downloading ? '生成中…' : '下载 PNG' }}
        </button>
        <button class="btn" @click="copyLink">
          {{ copied ? '已复制 ✓' : '复制分享链接' }}
        </button>
        <NuxtLink to="/cards/create" class="btn btn-ghost">我也要生成 →</NuxtLink>
      </div>

      <p v-if="copied && typeof copied === 'string'" class="copy-hint">{{ copied }}</p>
      <p v-if="downloadError" class="copy-hint" style="color: var(--negative)">{{ downloadError }}</p>

      <p class="text-secondary share-note">
        {{ card.player.displayName }} · {{ card.range.startLabel === card.range.endLabel ? card.range.startLabel : `${card.range.startLabel} ~ ${card.range.endLabel}` }}
        · 共 {{ card.summary.changeCount }} 条估算记录
      </p>
      <p class="text-secondary share-note">
        本卡片为生成时的数据快照，之后的数据与模板修改不会影响本卡片。
      </p>
    </div>
    <StatusBox v-else type="loading" message="正在加载卡片…" />
  </div>
</template>

<style scoped>
.share-page { max-width: 520px; margin: 0 auto; }
.share-visual {
  background: var(--bg-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius);
  padding: 14px;
}
.share-visual .card-visual { border-radius: 8px; }
.share-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 22px;
  flex-wrap: wrap;
}
.copy-hint {
  text-align: center;
  font-size: 13px;
  margin-top: 10px;
  color: var(--success);
  word-break: break-all;
}
.share-note { text-align: center; font-size: 12px; margin-top: 10px; }
</style>
