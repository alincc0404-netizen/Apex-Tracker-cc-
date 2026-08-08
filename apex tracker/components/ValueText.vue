<script setup lang="ts">
/** 缺失值统一展示：null/空 → 「暂无数据」（可选 missing 文案） */
const props = defineProps<{
  value?: string | number | null
  missing?: string
}>()

const display = computed(() => {
  if (props.value == null || props.value === '') return props.missing ?? '暂无数据'
  return String(props.value)
})
</script>

<template>
  <span :class="display === (missing ?? '暂无数据') ? 'text-secondary' : ''">{{ display }}</span>
</template>
