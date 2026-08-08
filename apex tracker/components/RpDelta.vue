<script setup lang="ts">
/** RP 变化：正负着色；null 显示「—」 */
const props = defineProps<{ value: number | null }>()

const text = computed(() =>
  props.value == null ? '—' : props.value > 0 ? `+${props.value}` : `${props.value}`
)
const cls = computed(() =>
  props.value == null ? '' : props.value > 0 ? 'rp-up' : props.value < 0 ? 'rp-down' : 'rp-zero'
)
</script>

<template>
  <span :class="['num', cls]">{{ text }}</span>
</template>
