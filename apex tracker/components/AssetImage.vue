<script setup lang="ts">
/** 图片组件：加载失败自动降级为深色占位（不显示破图） */
const props = defineProps<{
  src?: string | null
  alt?: string
  ratio?: string
}>()

const failed = ref(false)
watch(
  () => props.src,
  () => {
    failed.value = false
  }
)
</script>

<template>
  <div class="media-frame" :style="ratio ? { aspectRatio: ratio } : {}">
    <img
      v-if="src && !failed"
      :src="src"
      :alt="alt || ''"
      loading="lazy"
      @error="failed = true"
    />
    <div v-else class="media-placeholder">{{ alt || '暂无图片' }}</div>
  </div>
</template>
