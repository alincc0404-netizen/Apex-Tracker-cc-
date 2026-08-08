export function isBattleRoyaleMode(mode: string | null | undefined): boolean {
  const normalized = mode?.trim().toLowerCase().replace(/[-\s]+/g, '_')
  return normalized === 'br' || normalized === 'battle_royale'
}
