<template>
  <div class="champion-page">
    <main class="page-content">
      <ChampionSelector
        :champions="allChampions"
        :usedChampions="allUsedChampions"
        :hideDisabled="false"
        :allow-toggle-used="true"
        @select-champion="onSelect"
        @toggle-used="onToggleUsed"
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
import { storageUtils } from "../utils/storage";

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

const onToggleUsed = (champion: Champion) => {
  const id = champion.id;
  championUsageStore.markUnused(id);

  const state = storageUtils.loadTournament();
  if (state && state.matches) {
    let changed = false;
    for (const m of state.matches) {
      if (m.champion1 === id) {
        m.champion1 = null;
        changed = true;
      }
      if (m.champion2 === id) {
        m.champion2 = null;
        changed = true;
      }
    }
    if (changed) {
      storageUtils.saveTournament(state);
      tournamentMatches.value = state.matches;
      championUsageStore.syncFromMatches(state.matches);
    }
  }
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
