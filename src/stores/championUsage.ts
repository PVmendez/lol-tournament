import { ref } from "vue";
import type { Match } from "../types/index";

const usedChampionIds = ref<string[]>([]);

const markUsed = (id: string) => {
  if (!id) return;
  if (!usedChampionIds.value.includes(id)) usedChampionIds.value.push(id);
};

const markUnused = (id: string) => {
  usedChampionIds.value = usedChampionIds.value.filter((x) => x !== id);
};

const syncFromMatches = (matches: Match[] | undefined) => {
  if (!matches) return;
  const set = new Set<string>();
  for (const m of matches) {
    if (m.champion1) set.add(m.champion1);
    if (m.champion2) set.add(m.champion2);
  }
  usedChampionIds.value = Array.from(set);
};

export const championUsageStore = {
  usedChampionIds,
  markUsed,
  markUnused,
  syncFromMatches,
};
