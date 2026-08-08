<script setup lang="ts">
import { useCountdown } from '~/composables/useCountdown'

const props = defineProps<{ targetIso: string | null }>()
const { display, expired } = useCountdown(() => props.targetIso)
</script>

<template>
  <span :class="['num', { 'countdown-expired': expired }]">{{ display }}</span>
</template>
