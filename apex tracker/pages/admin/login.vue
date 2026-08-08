<script setup lang="ts">
definePageMeta({ layout: 'admin-login' })

const account = ref('')
const password = ref('')
const showPassword = ref(false)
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
    await $fetch('/api/admin/auth/login', { method: 'POST', body: { account: account.value, password: password.value } })
    await navigateTo('/admin')
  } catch (e: any) {
    error.value = e?.data?.message ?? '登录失败，请重试'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="admin-login-card card">
    <div class="admin-login-brand"><span class="admin-mark">AT</span><div><strong>ApexTracker</strong><small>CONTROL DECK</small></div></div>
    <div class="admin-eyebrow">RESTRICTED ACCESS</div>
    <h1>后台登录</h1>
    <p class="admin-login-subtitle">管理玩家绑定、同步状态与战绩资源。</p>
    <form @submit.prevent="submit">
      <label class="field-label" for="account">账号</label>
      <input id="account" v-model="account" class="input" autocomplete="username" placeholder="管理员账号" />
      <label class="field-label login-password-label" for="password">密码</label>
      <div class="password-field">
        <input id="password" v-model="password" :type="showPassword ? 'text' : 'password'" class="input" autocomplete="current-password" placeholder="管理员密码" />
        <button class="password-toggle" type="button" :aria-label="showPassword ? '隐藏密码' : '显示密码'" @click="showPassword = !showPassword">{{ showPassword ? '隐藏' : '显示' }}</button>
      </div>
      <p v-if="error" class="admin-login-error" role="alert">{{ error }}</p>
      <button class="btn btn-primary admin-login-submit" :disabled="loading">{{ loading ? '登录中…' : '进入管理后台' }}</button>
    </form>
  </div>
</template>
