<template>
  <div class="login-layout">
    <main class="login-main">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.login-layout {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  background:
    repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.015) 0 10px, transparent 10px 20px),
    var(--bg-page);
}
.login-main { width: 100%; max-width: 380px; }
</style>
