export type AdminToastKind = 'success' | 'error' | 'info' | 'warning'

export interface AdminToast {
  id: string
  kind: AdminToastKind
  title: string
  message?: string
  persistent?: boolean
}

export function useAdminToast() {
  const toasts = useState<AdminToast[]>('admin-toast-queue', () => [])

  function dismiss(id: string) {
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  function push(input: Omit<AdminToast, 'id'>) {
    const id = crypto.randomUUID()
    toasts.value = [...toasts.value.filter((toast) => toast.message !== input.message), { ...input, id }]
    if (!input.persistent && input.kind === 'success') {
      window.setTimeout(() => dismiss(id), 3200)
    }
    return id
  }

  return {
    toasts,
    dismiss,
    success: (title: string, message?: string) => push({ kind: 'success', title, message }),
    error: (title: string, message?: string) => push({ kind: 'error', title, message, persistent: true }),
    info: (title: string, message?: string) => push({ kind: 'info', title, message }),
    warning: (title: string, message?: string) => push({ kind: 'warning', title, message })
  }
}
