<script setup lang="ts">
import type { MapRef } from '~/types/api'
import { getMapAsset } from '~/utils/map-assets'

const props = withDefaults(defineProps<{
  map: MapRef
  ratio?: string
  loading?: 'lazy' | 'eager'
}>(), { ratio: '16 / 9', loading: 'lazy' })

const source = computed(() => getMapAsset(props.map) ?? '/assets/maps/map-placeholder.svg')
</script>

<template>
  <AssetImage :src="source" :alt="map.nameZh" :ratio="ratio" :loading="loading" />
</template>
