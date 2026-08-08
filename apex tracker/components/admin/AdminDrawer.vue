<script setup lang="ts">
const props = withDefaults(defineProps<{
  modelValue: boolean
  title: string
  description?: string
  width?: string
}>(), { width: '540px' })
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
function close() { emit('update:modelValue', false) }
</script>

<template>
  <Teleport to="body">
    <div v-if="props.modelValue" class="admin-overlay admin-drawer-overlay" @click.self="close">
      <aside class="admin-drawer" :style="{ '--admin-drawer-width': props.width }" role="dialog" aria-modal="true" :aria-label="props.title">
        <header class="admin-drawer-header">
          <div><h2>{{ props.title }}</h2><p v-if="props.description">{{ props.description }}</p></div>
          <button class="admin-icon-button" type="button" aria-label="关闭" @click="close">×</button>
        </header>
        <div class="admin-drawer-body"><slot /></div>
        <footer v-if="$slots.footer" class="admin-drawer-footer"><slot name="footer" /></footer>
      </aside>
    </div>
  </Teleport>
</template>
