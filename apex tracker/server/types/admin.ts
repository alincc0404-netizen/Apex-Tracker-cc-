export type AdminPlayerStatus = 'active' | 'disabled'
export type AdminPlayerResult = 'pending' | 'success' | 'failed'
export type AdminPlayerSource = 'Steam' | 'EA'

export interface AdminPlayer {
  slug: string
  uid: string
  displayName: string
  platform: 'PC'
  sourceNote: AdminPlayerSource
  rank: string | null
  rp: number | null
  legendKey: string | null
  isPublic: boolean
  pollingEnabled: boolean
  lastSyncedAt: string | null
  lastResult: AdminPlayerResult
  dataStatus: string
  status: AdminPlayerStatus
}

export class AdminOperationError extends Error {
  constructor(
    public readonly code: string,
    message = code,
    public readonly operationCause?: unknown
  ) {
    super(message)
    this.name = 'AdminOperationError'
  }
}
