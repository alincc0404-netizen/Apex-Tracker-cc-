<script setup lang="ts">
definePageMeta({ layout: 'admin-login' })

const account = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

async function submit() {
  if (!account.value || !password.value) {
    error.value = '请输入账号和密码'
    return
  }
  loading.value = true
  error.value = ''
  try {
    await $fetch('/api/admin/auth/login', {
      method: 'POST',
      body: { account: account.value, password: password.value }
    })
    await navigateTo('/admin')
  } catch (e: any) {
    error.value = e?.data?.message ?? '登录失败，请重试'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="card card-pad login-card">
    <h1 style="margin: 0 0 4px; font-size: 20px">ApexTracker 管理后台</h1>
    <p class="text-secondary" style="margin: 0 0 20px; font-size: 12px">管理员登录</p>

    <form @submit.prevent="submit">
      <div style="margin-bottom: 14px">
        <label class="field-label" for="account">账号</label>
        <input id="account" v-model="account" class="input" autocomplete="username" placeholder="管理员账号" />
      </div>
      <div style="margin-bottom: 18px">
        <label class="field-label" for="password">密码</label>
        <input
          id="password"
          v-model="password"
          type="password"
          class="input"
          autocomplete="current-password"
          placeholder="密码"
        />
      </div>

      <p v-if="error" style="color: var(--negative); font-size: 13px; margin: 0 0 12px">
        {{ error }}
      </p>

      <button class="btn btn-primary" style="width: 100%" :disabled="loading">
        {{ loading ? '登录中…' : '登录' }}
      </button>
    </form>

    <p class="text-secondary" style="font-size: 11px; margin: 18px 0 0; line-height: 1.7">
      账号与密码由 <code>.env</code> 的 <code>ADMIN_ACCOUNT</code> / <code>ADMIN_PASSWORD</code> 配置；未设置时默认 admin / admin123
    </p>
  </div>
</template>

<style scoped>
.login-card { padding: 28px 26px; }
</style>
