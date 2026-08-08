<script setup lang="ts">
const props = defineProps<{ modelValue: boolean; title: string; danger?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
function close() { emit('update:modelValue', false) }
</script>

<template>
  <Teleport to="body">
    <div v-if="props.modelValue" class="admin-overlay" @click.self="close">
      <section class="admin-dialog" :class="{ 'is-danger': props.danger }" role="dialog" aria-modal="true" :aria-label="props.title">
        <header class="admin-dialog-header"><h2>{{ props.title }}</h2><button class="admin-icon-button" type="button" aria-label="关闭" @click="close">×</button></header>
        <div class="admin-dialog-body"><slot /></div>
        <footer v-if="$slots.footer" class="admin-dialog-footer"><slot name="footer" /></footer>
      </section>
    </div>
  </Teleport>
</template>
