<script setup lang="ts">
import type { MapMode, PlayersResponse, PublicPlayer } from '~/types/api'
import { formatDateTime } from '~/utils/format'
import { isBattleRoyaleMode } from '~/utils/mode'

interface MapRotationsResponse {
  dataFreshness: string
  lastUpdatedAt: string
  modes: MapMode[]
}

const { data: maps } = await useFetch<MapRotationsResponse>('/api/public/map-rotations')
const { data: players } = await useFetch<PlayersResponse>('/api/public/players')

const brMode = computed(() => maps.value?.modes.find((m) => isBattleRoyaleMode(m.mode)))
const rankedMode = computed(() => maps.value?.modes.find((m) => m.mode === 'ranked'))

const recentPlayers = computed<PublicPlayer[]>(() =>
  [...(players.value?.players ?? [])]
    .sort((a, b) => (b.lastSyncedAt ?? '').localeCompare(a.lastSyncedAt ?? ''))
    .slice(0, 4)
)
</script>

<template>
  <div>
    <!-- Hero 标题 -->
    <section class="hero">
      <p class="hero-tag">APEX LEGENDS · 好友战绩查询</p>
      <h1 class="hero-title">
        不开游戏，也能看到<br />
        <span class="brand-accent">朋友们的战绩变化</span>
      </h1>
      <p class="hero-sub text-secondary">
        地图轮换 · 段位变化 · 一键生成战绩总结卡
      </p>
    </section>

    <!-- 当前地图 -->
    <section class="section-title">
      当前地图
      <NuxtLink to="/maps" class="more-link">查看全部轮换 →</NuxtLink>
    </section>

    <div v-if="maps" class="grid-2">
      <div v-if="brMode">
        <NuxtLink to="/maps" style="text-decoration: none">
          <MapModeCard :mode="brMode" large />
        </NuxtLink>
      </div>
      <div v-if="rankedMode">
        <NuxtLink to="/maps" style="text-decoration: none">
          <MapModeCard :mode="rankedMode" large />
        </NuxtLink>
      </div>
    </div>
    <StatusBox v-else type="loading" message="正在加载地图轮换…" />

    <!-- 好友玩家 -->
    <section class="flex-between" style="margin-top: 34px">
      <h2 class="section-title" style="margin: 0">好友玩家</h2>
      <NuxtLink to="/players" class="more-link">全部玩家 →</NuxtLink>
    </section>

    <div v-if="players" class="grid-cards" style="margin-top: 14px">
      <PlayerCard v-for="p in recentPlayers" :key="p.slug" :player="p" />
    </div>
    <StatusBox v-else type="loading" message="正在加载玩家…" />

    <!-- 最近战绩变化 -->
    <section style="margin-top: 34px">
      <h2 class="section-title">最近的估算战绩变化</h2>
      <div v-if="recentPlayers.length" class="card">
        <NuxtLink
          v-for="p in recentPlayers"
          :key="p.slug"
          :to="`/players/${p.slug}`"
          class="change-row change-row-link"
        >
          <div class="change-avatar">
            <AssetImage :src="p.legendImage" :alt="p.legendNameZh" ratio="1 / 1" />
          </div>
          <div class="change-meta">
            <div class="change-title">
              <span>{{ p.displayName }}</span>
              <span class="badge"><ValueText :value="p.rank" missing="未定级" /></span>
            </div>
            <div class="change-stats">
              <span>RP <b class="num"><ValueText :value="p.rp" /></b></span>
              <span>最近 <b><RpDelta :value="p.rpDelta" /></b></span>
            </div>
          </div>
          <div class="change-time text-secondary">同步于 {{ p.lastSyncedAt ? formatDateTime(p.lastSyncedAt) : '—' }}</div>
        </NuxtLink>
      </div>
      <StatusBox v-else-if="players" type="empty" title="还没有战绩变化" message="数据同步后这里会显示朋友的估算记录" />
    </section>

    <!-- 生成卡片 CTA -->
    <section class="cta slant">
      <div>
        <h2 style="margin: 0 0 6px">生成我的战绩卡片</h2>
        <p class="text-secondary" style="margin: 0">
          选择玩家与日期，套用模板，下载或分享给朋友
        </p>
      </div>
      <NuxtLink to="/cards/create" class="btn btn-primary">开始生成</NuxtLink>
    </section>

    <!-- 数据来源说明 -->
    <section class="disclaimer card card-pad" style="margin-top: 34px">
      <h3 style="margin: 0 0 8px; font-size: 14px">数据来源与估算说明</h3>
      <p class="text-secondary" style="margin: 0; font-size: 12px; line-height: 1.8">
        战绩记录由 Apex Legends Status API 的快照差异估算得出，可能合并多局、遗漏数据或无法识别实际使用英雄，<b>不代表官方单局记录</b>。
        伤害缺失时统一显示「暂无数据」。数据仅覆盖后台已绑定并公开的玩家。
      </p>
    </section>
  </div>
</template>

<style scoped>
.hero { padding: 26px 0 8px; }
.hero-tag {
  font-size: 12px;
  letter-spacing: 0.18em;
  color: var(--accent-orange);
  margin: 0 0 10px;
}
.hero-title { font-size: 34px; margin: 0 0 10px; line-height: 1.3; }
.hero-sub { margin: 0; font-size: 15px; }
.brand-accent { color: var(--accent-red); }

.section-title { display: flex; align-items: baseline; gap: 12px; }
.more-link { font-size: 13px; font-weight: 400; }

.change-row-link { text-decoration: none; color: var(--text-primary); }
.change-row-link:hover { background: rgba(255,255,255,0.03); text-decoration: none; }

.cta {
  margin-top: 40px;
  padding: 28px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  background:
    repeating-linear-gradient(45deg, rgba(227, 72, 62, 0.08) 0 10px, transparent 10px 20px),
    var(--bg-card);
  border: 1px solid rgba(227, 72, 62, 0.35);
  border-radius: var(--radius);
}
.cta h2 { font-size: 19px; }

@media (max-width: 600px) {
  .hero-title { font-size: 26px; }
  .cta { flex-direction: column; align-items: flex-start; }
}
</style>
