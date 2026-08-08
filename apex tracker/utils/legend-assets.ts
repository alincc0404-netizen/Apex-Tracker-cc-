// Generated from legends.manifest.json. Keep slugs stable for API mapping.
export const legendAssets = {
  'alter': { name: '变幻', image: '/assets/legends/webp/alter.webp', thumbnail: '/assets/legends/thumbs/alter.webp' },
  'ash': { name: '艾许', image: '/assets/legends/webp/ash.webp', thumbnail: '/assets/legends/thumbs/ash.webp' },
  'axle': { name: '艾瑟儿', image: '/assets/legends/webp/axle.webp', thumbnail: '/assets/legends/thumbs/axle.webp' },
  'ballistic': { name: '弹道', image: '/assets/legends/webp/ballistic.webp', thumbnail: '/assets/legends/thumbs/ballistic.webp' },
  'bangalore': { name: '班加罗尔', image: '/assets/legends/webp/bangalore.webp', thumbnail: '/assets/legends/thumbs/bangalore.webp' },
  'bloodhound': { name: '寻血猎犬', image: '/assets/legends/webp/bloodhound.webp', thumbnail: '/assets/legends/thumbs/bloodhound.webp' },
  'catalyst': { name: '卡特莉丝', image: '/assets/legends/webp/catalyst.webp', thumbnail: '/assets/legends/thumbs/catalyst.webp' },
  'caustic': { name: '腐蚀', image: '/assets/legends/webp/caustic.webp', thumbnail: '/assets/legends/thumbs/caustic.webp' },
  'conduit': { name: '导管', image: '/assets/legends/webp/conduit.webp', thumbnail: '/assets/legends/thumbs/conduit.webp' },
  'crypto': { name: '密客', image: '/assets/legends/webp/crypto.webp', thumbnail: '/assets/legends/thumbs/crypto.webp' },
  'fuse': { name: '暴雷', image: '/assets/legends/webp/fuse.webp', thumbnail: '/assets/legends/thumbs/fuse.webp' },
  'gibraltar': { name: '直布罗陀', image: '/assets/legends/webp/gibraltar.webp', thumbnail: '/assets/legends/thumbs/gibraltar.webp' },
  'horizon': { name: '地平线', image: '/assets/legends/webp/horizon.webp', thumbnail: '/assets/legends/thumbs/horizon.webp' },
  'lifeline': { name: '命脉', image: '/assets/legends/webp/lifeline.webp', thumbnail: '/assets/legends/thumbs/lifeline.webp' },
  'loba': { name: '罗芭', image: '/assets/legends/webp/loba.webp', thumbnail: '/assets/legends/thumbs/loba.webp' },
  'mad-maggie': { name: '疯玛吉', image: '/assets/legends/webp/mad-maggie.webp', thumbnail: '/assets/legends/thumbs/mad-maggie.webp' },
  'mirage': { name: '幻象', image: '/assets/legends/webp/mirage.webp', thumbnail: '/assets/legends/thumbs/mirage.webp' },
  'newcastle': { name: '纽卡斯尔', image: '/assets/legends/webp/newcastle.webp', thumbnail: '/assets/legends/thumbs/newcastle.webp' },
  'octane': { name: '动力小子', image: '/assets/legends/webp/octane.webp', thumbnail: '/assets/legends/thumbs/octane.webp' },
  'pathfinder': { name: '探路者', image: '/assets/legends/webp/pathfinder.webp', thumbnail: '/assets/legends/thumbs/pathfinder.webp' },
  'rampart': { name: '兰伯特', image: '/assets/legends/webp/rampart.webp', thumbnail: '/assets/legends/thumbs/rampart.webp' },
  'revenant': { name: '亡灵', image: '/assets/legends/webp/revenant.webp', thumbnail: '/assets/legends/thumbs/revenant.webp' },
  'seer': { name: '希尔', image: '/assets/legends/webp/seer.webp', thumbnail: '/assets/legends/thumbs/seer.webp' },
  'sparrow': { name: '雀影', image: '/assets/legends/webp/sparrow.webp', thumbnail: '/assets/legends/thumbs/sparrow.webp' },
  'valkyrie': { name: '瓦尔基里', image: '/assets/legends/webp/valkyrie.webp', thumbnail: '/assets/legends/thumbs/valkyrie.webp' },
  'vantage': { name: '万蒂奇', image: '/assets/legends/webp/vantage.webp', thumbnail: '/assets/legends/thumbs/vantage.webp' },
  'wattson': { name: '沃特森', image: '/assets/legends/webp/wattson.webp', thumbnail: '/assets/legends/thumbs/wattson.webp' },
  'wraith': { name: '恶灵', image: '/assets/legends/webp/wraith.webp', thumbnail: '/assets/legends/thumbs/wraith.webp' },
} as const;

export type LegendSlug = keyof typeof legendAssets;

const aliasEntries: Record<string, LegendSlug> = {
  'mad maggie': 'mad-maggie',
  madmaggie: 'mad-maggie',
  'mad-maggie': 'mad-maggie',
  '疯马吉': 'mad-maggie',
  '疯玛吉': 'mad-maggie',
  '瘋狂瑪吉': 'mad-maggie',
  '变幻': 'alter',
  '變幻': 'alter',
  '阿尔特': 'alter',
  '阿爾特': 'alter',
  '艾瑟儿': 'axle',
  '艾瑟兒': 'axle',
  '雀影': 'sparrow'
}

for (const [slug, asset] of Object.entries(legendAssets)) {
  aliasEntries[slug] = slug as LegendSlug
  aliasEntries[asset.name.toLowerCase()] = slug as LegendSlug
}

export function resolveLegendSlug(value?: string | null): LegendSlug | null {
  const normalized = value?.trim().toLowerCase()
  return normalized ? aliasEntries[normalized] ?? null : null
}

export function getLegendAsset(value?: string | null) {
  const slug = resolveLegendSlug(value)
  return slug ? legendAssets[slug] : null
}
