<template>
  <div class="statistics">
    <div class="stat-title"><BarChartOutlined /> Estadísticas</div>

    <div class="stat-section">
      <h4>Ranking de Victorias</h4>
      <div class="ranking-list">
        <div
          v-for="(player, index) in sortedByWins"
          :key="player.id"
          class="ranking-item"
        >
          <span class="rank-position">#{{ index + 1 }}</span>
          <span class="rank-name">{{ player.name }}</span>
          <span class="rank-stats"
            >{{ player.wins }}V - {{ player.losses }}D</span
          >
        </div>
        <div v-if="players.length === 0" class="empty-message">
          Sin datos aún
        </div>
      </div>
    </div>

    <div class="stat-section">
      <h4>Campeones Usados</h4>
      <div class="champions-list">
        <div
          v-for="championId in Object.keys(championUsageMap)"
          :key="championId"
          class="champion-image-card"
        >
          <img
            :src="getChampionImage(championId)"
            :alt="getChampionName(championId)"
            :title="getChampionName(championId)"
            class="champion-image"
            @error="(e) => (e.target as HTMLImageElement).style.display = 'none'"
          />
        </div>
        <div
          v-if="Object.keys(championUsageMap).length === 0"
          class="empty-message"
        >
          Sin campeones seleccionados
        </div>
      </div>
    </div>

    <div class="stat-section">
      <h4>Progreso</h4>
      <div class="progress-stats">
        <div class="progress-item">
          <span>Partidas Completadas</span>
          <span class="progress-number">{{ completedMatches }}</span>
        </div>
        <div class="progress-item">
          <span>Partidas Pendientes</span>
          <span class="progress-number">{{ pendingMatches }}</span>
        </div>
        <div class="progress-item">
          <span>Ronda Actual</span>
          <span class="progress-number">{{ currentRound }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BarChartOutlined } from "@ant-design/icons-vue";
import { computed } from "vue";
import type { Player, Match, Champion } from "../types/index";

interface Props {
  players: Player[];
  matches: Match[];
  currentRound: number;
  champions?: Champion[];
}

const props = defineProps<Props>();

const sortedByWins = computed(() => {
  return [...props.players].sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    return a.losses - b.losses;
  });
});

const championUsageMap = computed(() => {
  const map: Record<string, number> = {};
  props.players.forEach((player) => {
    player.championUsed.forEach((champion) => {
      map[champion] = (map[champion] || 0) + 1;
    });
  });
  return map;
});

const completedMatches = computed(() => {
  return props.matches.filter((m) => m.status === "completed").length;
});

const pendingMatches = computed(() => {
  return props.matches.filter((m) => m.status === "pending").length;
});

const getChampionImage = (championId: string): string => {
  if (!props.champions) return "";
  const champ = props.champions.find((c) => c.id === championId);
  return champ?.imageUrl || "";
};

const getChampionName = (championId: string): string => {
  if (!props.champions) return championId;
  const champ = props.champions.find((c) => c.id === championId);
  return champ?.name || championId;
};
</script>

<style scoped>
.statistics {
  background: linear-gradient(135deg, #0a1428 0%, #0f2438 100%);
  border: 2px solid #0a8fff;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 4px 15px rgba(10, 143, 255, 0.2);
}

.stat-title {
  font-size: 1.3em;
  color: #0a8fff;
  font-weight: bold;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 2px solid #0a3a5c;
}

.stat-section {
  margin-bottom: 20px;
}

.stat-section h4 {
  color: #0fb9ff;
  font-size: 1em;
  margin: 0 0 10px 0;
  padding-bottom: 8px;
  border-bottom: 1px solid #0a3a5c;
}

.ranking-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ranking-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  background: #0f2438;
  border-radius: 4px;
  border-left: 3px solid #0a8fff;
}

.rank-position {
  font-weight: bold;
  color: #0a8fff;
  min-width: 35px;
  font-size: 0.9em;
}

.rank-name {
  flex: 1;
  color: #f0f0f0;
  font-weight: 500;
}

.rank-stats {
  color: #888;
  font-size: 0.85em;
}

.champions-list {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  max-height: 300px;
  overflow-y: auto;
}

.champion-image-card {
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 1;
  border-radius: 4px;
  background: #051a28;
  border: 2px solid #0a8fff;
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
}

.champion-image-card:hover {
  border-color: #0fb9ff;
  box-shadow: 0 0 12px rgba(10, 143, 255, 0.5);
  transform: scale(1.05);
}

.champion-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
}

.champion-stat {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 8px;
  background: #0f2438;
  border-radius: 4px;
  border-left: 2px solid #ffa500;
}

.champion-image-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 4px;
  background: #051a28;
  border: 1px solid #0a8fff;
  flex-shrink: 0;
}

.champion-thumbnail {
  width: 38px;
  height: 38px;
  border-radius: 3px;
  object-fit: cover;
  object-position: center top;
}

.champion-name-label {
  color: #f0f0f0;
  flex: 1;
  font-weight: 500;
  font-size: 0.9em;
}

.champion-name {
  color: #f0f0f0;
  flex: 1;
  font-weight: 500;
}

.champion-count {
  background: #0a3a5c;
  color: #0a8fff;
  padding: 2px 8px;
  border-radius: 3px;
  font-weight: bold;
  font-size: 0.85em;
}

.progress-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 10px;
}

.progress-item {
  background: #0f2438;
  border: 1px solid #0a8fff;
  border-radius: 4px;
  padding: 10px;
  text-align: center;
}

.progress-item span:first-child {
  display: block;
  color: #888;
  font-size: 0.85em;
  margin-bottom: 5px;
}

.progress-number {
  display: block;
  color: #0a8fff;
  font-size: 1.5em;
  font-weight: bold;
}

.empty-message {
  text-align: center;
  color: #666;
  padding: 15px;
  font-style: italic;
}

.champions-list::-webkit-scrollbar {
  width: 6px;
}

.champions-list::-webkit-scrollbar-track {
  background: #0a1428;
  border-radius: 10px;
}

.champions-list::-webkit-scrollbar-thumb {
  background: #0a8fff;
  border-radius: 10px;
}

.champions-list::-webkit-scrollbar-thumb:hover {
  background: #0fb9ff;
}
</style>
