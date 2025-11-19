<template>
  <div class="champion-page">
    <main class="page-content">
      <ChampionSelector
        :champions="allChampions"
        :usedChampions="allUsedChampions"
        :hideDisabled="false"
        @select-champion="onSelect"
      />
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import ChampionSelector from "../components/ChampionSelector.vue";
import type { Champion, Match } from "../types/index";
import { fetchAllChampions } from "../utils/championService";
import { championUsageStore } from "../stores/championUsage";

const allChampions = ref<Champion[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);
const tournamentMatches = ref<Match[]>([]);

const storeUsedChampions = championUsageStore.usedChampionIds;

const allUsedChampions = computed(() => {
  const set = new Set<string>(storeUsedChampions.value);

  for (const match of tournamentMatches.value) {
    if (match.champion1) set.add(match.champion1);
    if (match.champion2) set.add(match.champion2);
  }

  return Array.from(set);
});

onMounted(async () => {
  try {
    loading.value = true;
    error.value = null;
    const data = await fetchAllChampions();
    allChampions.value = data;

    const savedState = localStorage.getItem("tournamentState");
    if (savedState) {
      const state = JSON.parse(savedState);
      tournamentMatches.value = state.matches || [];
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : String(err);
    console.error("Error loading champions in ChampionPage:", err);
  } finally {
    loading.value = false;
  }
});

const onSelect = (champion: Champion) => {
  championUsageStore.markUsed(champion.id);
};
</script>

<style scoped>
.champion-page {
  padding: 20px;
}
.page-header h2 {
  color: var(--primary);
  display: flex;
  align-items: center;
  gap: 8px;
}
.page-content {
  margin-top: 16px;
}
</style>
