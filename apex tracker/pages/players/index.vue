<script setup lang="ts">
import type { PublicPlayer } from '~/types/api'

const { data, status } = await useFetch<{ dataFreshness: string; players: PublicPlayer[] }>(
  '/api/public/players'
)

const query = ref('')

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return data.value?.players ?? []
  return (data.value?.players ?? []).filter(
    (p) => p.displayName.toLowerCase().includes(q) || p.slug.includes(q)
  )
})
</script>

<template>
  <div>
    <h1 class="page-title">玩家战绩</h1>
    <p class="text-secondary page-sub">
      仅展示后台已绑定且公开的玩家。输入名称搜索。
    </p>

    <div class="search-bar">
      <input
        v-model="query"
        type="search"
        class="input"
        placeholder="搜索玩家显示名…"
        aria-label="搜索玩家"
      />
    </div>

    <div v-if="status === 'pending'" class="grid-cards">
      <StatusBox type="loading" message="正在加载玩家…" />
    </div>
    <div v-else-if="filtered.length" class="grid-cards">
      <PlayerCard v-for="p in filtered" :key="p.slug" :player="p" />
    </div>
    <StatusBox
      v-else
      type="empty"
      title="没有找到玩家"
      message="该玩家尚未由管理员绑定，或搜索无结果"
    />
  </div>
</template>

<style scoped>
.page-title { margin: 0 0 6px; }
.page-sub { margin: 0 0 20px; font-size: 13px; }
.search-bar { max-width: 420px; margin-bottom: 20px; }
</style>
