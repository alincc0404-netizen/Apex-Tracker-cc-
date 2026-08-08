<script setup lang="ts">
const { toasts, dismiss } = useAdminToast()
</script>

<template>
  <Teleport to="body">
    <div class="admin-toast-center" aria-live="polite" aria-atomic="false">
      <article v-for="toast in toasts" :key="toast.id" class="admin-toast" :class="`is-${toast.kind}`">
        <span class="admin-toast-mark" aria-hidden="true">{{ toast.kind === 'success' ? '✓' : toast.kind === 'error' ? '!' : '•' }}</span>
        <div><strong>{{ toast.title }}</strong><p v-if="toast.message">{{ toast.message }}</p></div>
        <button type="button" aria-label="关闭提示" @click="dismiss(toast.id)">×</button>
      </article>
    </div>
  </Teleport>
</template>
