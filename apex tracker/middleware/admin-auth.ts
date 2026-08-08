/**
 * 后台路由守卫：未登录跳转 /admin/login。
 * 服务端直接读 HttpOnly cookie；客户端走 /me 接口（浏览器自动携带 cookie）。
 */
export default defineNuxtRouteMiddleware(async () => {
  if (import.meta.server) {
    const headers = useRequestHeaders(['cookie'])
    const hasSession = (headers.cookie ?? '')
      .split(';')
      .some((c) => c.trim().startsWith('admin_session='))
    if (!hasSession) return navigateTo('/admin/login')
    return
  }
  try {
    await $fetch('/api/admin/auth/me')
  } catch {
    return navigateTo('/admin/login')
  }
})
