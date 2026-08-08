/**
 * 倒计时 composable：每秒刷新，目标时间已过时显示「正在更新」。
 */
export function useCountdown(targetIso: () => string | null) {
  const now = ref(Date.now())
  let timer: ReturnType<typeof setInterval> | null = null

  onMounted(() => {
    timer = setInterval(() => {
      now.value = Date.now()
    }, 1000)
  })
  onUnmounted(() => {
    if (timer) clearInterval(timer)
  })

  const target = computed(() => {
    const value = targetIso()
    return value ? Date.parse(value) : Number.NaN
  })
  const remainingMs = computed(() =>
    Number.isFinite(target.value) ? Math.max(0, target.value - now.value) : 0
  )
  const expired = computed(() => !Number.isFinite(target.value) || remainingMs.value <= 0)

  const display = computed(() => {
    if (expired.value) return '正在更新'
    const s = Math.floor(remainingMs.value / 1000)
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    const pad = (n: number) => String(n).padStart(2, '0')
    return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
  })

  return { display, expired, remainingMs }
}
