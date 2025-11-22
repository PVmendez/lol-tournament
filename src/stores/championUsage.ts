import { ref } from "vue";
import type { Match } from "../types";

const usedChampionIds = ref<string[]>([]);

function markUsed(id: string) {
  if (!id) return;
  if (!usedChampionIds.value.includes(id)) {
    usedChampionIds.value.push(id);
  }
}

function markUnused(id: string) {
  if (!id) return;
  const idx = usedChampionIds.value.indexOf(id);
  if (idx !== -1) usedChampionIds.value.splice(idx, 1);
}

function syncFromMatches(matches: Match[] | undefined) {
  const set = new Set<string>();
  if (matches && Array.isArray(matches)) {
    for (const m of matches) {
      if (m.champion1) set.add(m.champion1);
      if (m.champion2) set.add(m.champion2);
    }
  }
  for (const id of usedChampionIds.value) set.add(id);
  usedChampionIds.value = Array.from(set);
}

export const championUsageStore = {
  usedChampionIds,
  markUsed,
  markUnused,
  syncFromMatches,
};

export default championUsageStore;
