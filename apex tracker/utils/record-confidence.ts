import type { PublicChange } from '~/types/api'

/** These guardrails are intentionally centralized so labels stay consistent across pages. */
export const ESTIMATE_THRESHOLDS = {
  maxKillsPerSnapshot: 30,
  maxDamagePerSnapshot: 10000
} as const

export function isMergeSuspected(change: Pick<PublicChange, 'killsDelta' | 'damage' | 'qualityFlags'>): boolean {
  return change.qualityFlags.includes('merge-suspected')
    || (change.killsDelta != null && change.killsDelta > ESTIMATE_THRESHOLDS.maxKillsPerSnapshot)
    || (change.damage != null && change.damage > ESTIMATE_THRESHOLDS.maxDamagePerSnapshot)
}

export function getQualityLabel(change: Pick<PublicChange, 'killsDelta' | 'damage' | 'qualityFlags'>): string | null {
  return isMergeSuspected(change) ? '可能合并多局' : null
}
