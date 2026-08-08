<script setup lang="ts">
import { getLegendAsset, resolveLegendSlug } from '~/utils/legend-assets'

const props = withDefaults(
  defineProps<{
    legendKey?: string | null
    legendName?: string | null
    size?: 'full' | 'thumb'
    ratio?: string
    loading?: 'lazy' | 'eager'
  }>(),
  { size: 'thumb', ratio: '8 / 9', loading: 'lazy' }
)

const asset = computed(() => getLegendAsset(props.legendKey ?? props.legendName))
const slug = computed(() => resolveLegendSlug(props.legendKey ?? props.legendName))
const image = computed(
  () =>
    asset.value?.[props.size === 'full' ? 'image' : 'thumbnail'] ??
    `/assets/legends/legend-placeholder${props.size === 'full' ? '' : '-thumb'}.webp`
)
const name = computed(() => asset.value?.name ?? props.legendName ?? '未知英雄')
const alt = computed(() => (slug.value ? `${name.value} · ${slug.value}` : name.value))
</script>

<template>
  <AssetImage :src="image" :alt="alt" :ratio="ratio" :loading="loading" />
</template>
