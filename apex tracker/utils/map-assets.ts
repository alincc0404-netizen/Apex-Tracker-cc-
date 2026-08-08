import type { MapRef } from '~/types/api'

const localMapAssets: Record<string, string> = {
  'kings-canyon': '/assets/maps/kings-canyon.png',
  'worlds-edge': '/assets/maps/worlds-edge.png',
  olympus: '/assets/maps/olympus.png',
  'storm-point': '/assets/maps/storm-point.png',
  'broken-moon': '/assets/maps/broken-moon.png'
}

export function getMapAsset(map: MapRef | null | undefined): string | null {
  if (!map) return null
  return map.imageUrl || (map.key ? localMapAssets[map.key] ?? null : null)
}

export function hasLocalMapAsset(map: MapRef | null | undefined): boolean {
  return Boolean(map?.key && localMapAssets[map.key])
}
