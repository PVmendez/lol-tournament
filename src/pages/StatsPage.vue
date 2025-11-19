<template>
  <div class="stats-page">
    <main class="page-content">
      <h1><BarChartOutlined /> Estadísticas del Torneo</h1>

      <section class="stats-section">
        <h2><TrophyOutlined /> Rankings</h2>
        <div class="rankings-container">
          <table class="rankings-table">
            <thead>
              <tr>
                <th>Posición</th>
                <th>Jugador</th>
                <th>Victorias</th>
                <th>Derrotas</th>
                <th>Tasa de Éxito</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(player, index) in sortedPlayers"
                :key="player.id"
                :class="{ champion: index === 0 }"
              >
                <td class="position">
                  <span v-if="index === 0" class="medal">🥇</span>
                  <span v-else-if="index === 1" class="medal">🥈</span>
                  <span v-else-if="index === 2" class="medal">🥉</span>
                  <span v-else>#{{ index + 1 }}</span>
                </td>
                <td class="player-name">{{ player.name }}</td>
                <td class="wins">{{ player.wins }}</td>
                <td class="losses">{{ player.losses }}</td>
                <td class="win-rate">{{ getWinRate(player) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="stats-section">
        <h2>💪 Campeones Usados</h2>
        <div v-if="usedChampionsGrid.length > 0" class="champions-grid">
          <div
            v-for="champion in usedChampionsGrid"
            :key="champion.id"
            class="champion-card"
          >
            <img
              :src="champion.imageUrl"
              :alt="champion.name"
              :title="champion.name"
            />
            <div class="champion-count">
              {{ usedCountMap.get(champion.id) || 0 }}
            </div>
          </div>
        </div>
        <p v-else class="no-data">No hay campeones usados aún</p>
      </section>

      <section class="stats-section">
        <h2><FileTextOutlined /> Historial de Enfrentamientos</h2>
        <div v-if="completedMatches.length > 0" class="match-history">
          <div
            v-for="match in completedMatches"
            :key="match.id"
            class="match-card"
          >
            <div class="match-header">
              <span class="bracket-type">{{
                getBracketLabel(match.bracket)
              }}</span>
              <span class="round-number">Ronda {{ match.round }}</span>
            </div>
            <div class="match-result">
              <div class="player-section">
                <div class="player-name">
                  {{ playersMap.get(match.player1 || "") || "TBD" }}
                </div>
                <img
                  v-if="match.champion1"
                  :src="getChampionImage(match.champion1)"
                  :alt="getChampionName(match.champion1)"
                  class="champion-img"
                />
              </div>
              <div class="vs-divider">
                <span class="result-badge winner">{{
                  match.winner === match.player1 ? "GANADOR" : "PERDEDOR"
                }}</span>
              </div>
              <div class="player-section">
                <img
                  v-if="match.champion2"
                  :src="getChampionImage(match.champion2)"
                  :alt="getChampionName(match.champion2)"
                  class="champion-img"
                />
                <div class="player-name">
                  {{ playersMap.get(match.player2 || "") || "TBD" }}
                </div>
              </div>
            </div>
          </div>
        </div>
        <p v-else class="no-data">No hay enfrentamientos completados aún</p>
      </section>

      <section class="stats-section">
        <h2><ClockCircleOutlined /> Progreso del Torneo</h2>
        <div class="progress-container">
          <div class="progress-stat">
            <div class="stat-label">Enfrentamientos Completados</div>
            <div class="stat-value">
              {{ completedMatches.length }} / {{ allMatches.length }}
            </div>
            <div class="progress-bar">
              <div
                class="progress-fill"
                :style="{ width: getProgressPercentage() }"
              ></div>
            </div>
          </div>
          <div class="progress-info">
            <div class="info-card">
              <div class="info-label">Fase Actual</div>
              <div class="info-value">{{ getCurrentPhase() }}</div>
            </div>
            <div class="info-card">
              <div class="info-label">Ronda Actual</div>
              <div class="info-value">{{ currentRound }}</div>
            </div>
            <div class="info-card">
              <div class="info-label">Estado de Final Grand</div>
              <div
                class="info-value"
                :class="{
                  'not-ready': !grandFinalReady,
                  ready: grandFinalReady,
                }"
              >
                <template v-if="grandFinalReady">
                  <CheckCircleOutlined />
                  <span>Lista</span>
                </template>
                <template v-else>
                  <CloseCircleOutlined />
                  <span>Pendiente</span>
                </template>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="stats-section">
        <h2>🎯 Estructura del Torneo</h2>
        <div class="structure-info">
          <div class="structure-card">
            <h3>Winner Bracket (WB)</h3>
            <p class="stat">Matches: {{ wbMatches.length }}</p>
            <p class="stat">
              Completados:
              {{ wbMatches.filter((m) => m.status === "completed").length }}
            </p>
          </div>
          <div class="structure-card">
            <h3>Loser Bracket (LB)</h3>
            <p class="stat">Matches: {{ lbMatches.length }}</p>
            <p class="stat">
              Completados:
              {{ lbMatches.filter((m) => m.status === "completed").length }}
            </p>
          </div>
          <div class="structure-card">
            <h3>Grand Final Qualifier</h3>
            <p class="stat">
              <template v-if="qualifierMatch && qualifierMatch.winner">
                <CheckCircleOutlined />
                <span>Completado</span>
              </template>
              <template v-else-if="qualifierMatch && !qualifierMatch.winner">
                <CloseCircleOutlined />
                <span>Pendiente</span>
              </template>
              <template v-else>
                <span>N/A</span>
              </template>
            </p>
          </div>
          <div class="structure-card">
            <h3>Grand Final (BO3)</h3>
            <p class="stat">Matches: {{ bo3Matches.length }}</p>
            <p class="stat">
              Completados:
              {{ bo3Matches.filter((m) => m.status === "completed").length }}
            </p>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, defineProps, watch } from "vue";
import type { Match, Player, Champion } from "../types/index";
import { CHAMPIONS } from "../data/champions";
import { fetchAllChampions } from "../utils/championService";
import {
  BarChartOutlined,
  TrophyOutlined,
  FileTextOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
} from "@ant-design/icons-vue";

const props = withDefaults(
  defineProps<{
    matches?: Match[];
    players?: Player[];
    currentRound?: number;
    champions?: Champion[];
  }>(),
  {
    matches: () => [],
    players: () => [],
    currentRound: 1,
    champions: () => [],
  }
);

const allMatches = ref<Match[]>([]);
const allPlayers = ref<Player[]>([]);
const allChampions = ref<Champion[]>([]);
const currentRoundVal = ref(1);

onMounted(() => {
  if (props.matches && props.matches.length > 0) {
    allMatches.value = props.matches;
  } else {
    const savedState = localStorage.getItem("tournamentState");
    if (savedState) {
      const parsed = JSON.parse(savedState);
      allMatches.value = parsed.matches || [];
    }
  }

  if (props.players && props.players.length > 0) {
    allPlayers.value = props.players;
  } else {
    const savedState = localStorage.getItem("tournamentState");
    if (savedState) {
      const parsed = JSON.parse(savedState);
      allPlayers.value = parsed.players || [];
    }
  }

  if (props.currentRound) {
    currentRoundVal.value = props.currentRound;
  } else {
    const savedState = localStorage.getItem("tournamentState");
    if (savedState) {
      const parsed = JSON.parse(savedState);
      currentRoundVal.value = parsed.currentRound || 1;
    }
  }

  if (props.champions && props.champions.length > 0) {
    allChampions.value = props.champions;
  } else {
    fetchAllChampions()
      .then((data) => {
        allChampions.value = data;
      })
      .catch(() => {
        allChampions.value = CHAMPIONS;
      });
  }
});

watch(
  () => [props.matches, props.players, props.currentRound, props.champions],
  () => {
    if (props.matches?.length) allMatches.value = props.matches;
    if (props.players?.length) allPlayers.value = props.players;
    if (props.currentRound) currentRoundVal.value = props.currentRound;
    if (props.champions?.length) allChampions.value = props.champions;
  }
);

const sortedPlayers = computed(() => {
  return [...allPlayers.value].sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    return a.losses - b.losses;
  });
});

const completedMatches = computed(() => {
  return allMatches.value.filter((m) => m.status === "completed").reverse();
});

const wbMatches = computed(() => {
  return allMatches.value.filter((m) => m.bracket === "winner");
});

const lbMatches = computed(() => {
  return allMatches.value.filter((m) => m.bracket === "loser");
});

const bo3Matches = computed(() => {
  return allMatches.value.filter(
    (m) => m.bracket === "qualifier" && m.round === 4
  );
});

const qualifierMatch = computed(() => {
  return allMatches.value.find((m) => m.bracket === "qualifier" && m.round < 4);
});

const grandFinalMatch = computed(() => {
  return allMatches.value.find((m) => m.id === "match-grand-final");
});

const grandFinalReady = computed(() => {
  const gf = grandFinalMatch.value;
  return gf && gf.player1 && gf.player2;
});

const playersMap = computed(() => {
  const map = new Map<string, string>();
  allPlayers.value.forEach((p) => map.set(p.id, p.name));
  return map;
});

const championsMap = computed(() => {
  const map = new Map<string, Champion>();
  allChampions.value.forEach((c) => map.set(c.id, c));
  return map;
});

const usedChampionsGrid = computed(() => {
  const usedIds = new Set<string>();
  allMatches.value.forEach((m) => {
    if (m.champion1) usedIds.add(m.champion1);
    if (m.champion2) usedIds.add(m.champion2);
  });

  return Array.from(usedIds)
    .map((id) => championsMap.value.get(id))
    .filter((c) => c !== undefined) as Champion[];
});

const usedCountMap = computed(() => {
  const map = new Map<string, number>();
  allMatches.value.forEach((m) => {
    if (m.champion1) map.set(m.champion1, (map.get(m.champion1) || 0) + 1);
    if (m.champion2) map.set(m.champion2, (map.get(m.champion2) || 0) + 1);
  });
  return map;
});

const getWinRate = (player: Player): string => {
  const total = player.wins + player.losses;
  if (total === 0) return "0%";
  return ((player.wins / total) * 100).toFixed(1) + "%";
};

const getProgressPercentage = (): string => {
  if (allMatches.value.length === 0) return "0%";
  return (
    ((completedMatches.value.length / allMatches.value.length) * 100).toFixed(
      0
    ) + "%"
  );
};

const getCurrentPhase = (): string => {
  if (
    !allMatches.value.some(
      (m) => m.bracket === "winner" || m.bracket === "loser"
    )
  ) {
    return "Pendiente";
  }
  const gfQualifier = qualifierMatch.value;
  if (!gfQualifier) return "Fase 1: WB + LB";
  if (!gfQualifier.winner) return "Fase 1: WB + LB + Qualifier";
  if (!grandFinalReady.value) return "Fase 2: Grand Final (En preparación)";
  return "Fase 2: Grand Final (En curso)";
};

const getBracketLabel = (bracket: string): string => {
  switch (bracket) {
    case "winner":
      return "Winner Bracket";
    case "loser":
      return "Loser Bracket";
    case "qualifier":
      return "Grand Final Qualifier";
    default:
      return "Grand Final";
  }
};

const getChampionImage = (championId: string): string => {
  const champion = championsMap.value.get(championId);
  return champion?.imageUrl || "";
};

const getChampionName = (championId: string): string => {
  const champion = championsMap.value.get(championId);
  return champion?.name || "Unknown";
};
</script>

<style scoped>
.stats-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
  padding: 2rem;
}

.page-content {
  max-width: 1200px;
  margin: 0 auto;
}

h1 {
  text-align: center;
  color: #fff;
  margin-bottom: 3rem;
  font-size: 2.5rem;
  text-shadow: 0 2px 10px rgba(255, 165, 0, 0.3);
}

.stats-section {
  margin-bottom: 3rem;
  background: rgba(20, 20, 40, 0.8);
  border: 2px solid rgba(255, 165, 0, 0.3);
  border-radius: 12px;
  padding: 2rem;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.stats-section h2 {
  color: #ffa500;
  margin-bottom: 1.5rem;
  font-size: 1.5rem;
  text-shadow: 0 2px 10px rgba(255, 165, 0, 0.2);
}

.rankings-container {
  overflow-x: auto;
}

.rankings-table {
  width: 100%;
  border-collapse: collapse;
  color: #fff;
}

.rankings-table thead tr {
  background: rgba(255, 165, 0, 0.1);
  border-bottom: 2px solid rgba(255, 165, 0, 0.3);
}

.rankings-table th {
  padding: 1rem;
  text-align: left;
  color: #ffa500;
  font-weight: 600;
  text-transform: uppercase;
  font-size: 0.9rem;
}

.rankings-table td {
  padding: 1rem;
  border-bottom: 1px solid rgba(255, 165, 0, 0.1);
}

.rankings-table tbody tr {
  transition: background 0.3s ease;
}

.rankings-table tbody tr:hover {
  background: rgba(255, 165, 0, 0.05);
}

.rankings-table tbody tr.champion {
  background: rgba(255, 215, 0, 0.1);
  border-left: 4px solid #ffd700;
}

.position {
  font-weight: 600;
  width: 80px;
}

.medal {
  display: inline-block;
  font-size: 1.3rem;
  margin-right: 0.5rem;
}

.player-name {
  font-weight: 500;
  min-width: 150px;
}

.wins {
  color: #4ade80;
  font-weight: 600;
}

.losses {
  color: #f87171;
  font-weight: 600;
}

.win-rate {
  color: #60a5fa;
  font-weight: 600;
}

/* Champions Grid */
.champions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 1rem;
}

.champion-card {
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  border: 2px solid rgba(255, 165, 0, 0.2);
}

.champion-card:hover {
  transform: scale(1.05);
  box-shadow: 0 0 20px rgba(255, 165, 0, 0.4);
}

.champion-card img {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  display: block;
}

.champion-count {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  background: rgba(255, 165, 0, 0.9);
  color: #000;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-weight: 600;
  font-size: 0.9rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

/* Match History */
.match-history {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.match-card {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 165, 0, 0.2);
  border-radius: 8px;
  padding: 1.5rem;
  transition: border-color 0.3s ease;
}

.match-card:hover {
  border-color: rgba(255, 165, 0, 0.5);
}

.match-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 1rem;
  font-size: 0.9rem;
}

.bracket-type {
  color: #60a5fa;
  font-weight: 600;
  text-transform: uppercase;
}

.round-number {
  color: #a78bfa;
  font-weight: 600;
}

.match-result {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: 1rem;
  align-items: center;
}

.player-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.match-result .player-name {
  color: #fff;
  font-weight: 500;
  text-align: center;
  word-break: break-word;
}

.champion-img {
  width: 60px;
  height: 60px;
  border-radius: 6px;
  border: 2px solid rgba(255, 165, 0, 0.3);
  object-fit: cover;
}

.vs-divider {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 80px;
}

.result-badge {
  background: rgba(255, 165, 0, 0.2);
  color: #ffa500;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  font-weight: 600;
  font-size: 0.8rem;
  border: 1px solid rgba(255, 165, 0, 0.4);
}

.progress-container {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.progress-stat {
  flex: 1;
}

.stat-label {
  color: #a78bfa;
  font-weight: 600;
  margin-bottom: 0.5rem;
  font-size: 0.9rem;
  text-transform: uppercase;
}

.stat-value {
  color: #fff;
  font-size: 1.8rem;
  font-weight: 600;
  margin-bottom: 0.75rem;
}

.progress-bar {
  width: 100%;
  height: 8px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid rgba(255, 165, 0, 0.2);
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #ffa500, #ff8c00);
  transition: width 0.5s ease;
}

.progress-info {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.info-card {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 165, 0, 0.2);
  border-radius: 8px;
  padding: 1rem;
  text-align: center;
}

.info-label {
  color: #a78bfa;
  font-weight: 600;
  font-size: 0.85rem;
  text-transform: uppercase;
  margin-bottom: 0.5rem;
}

.info-value {
  color: #fff;
  font-size: 1.2rem;
  font-weight: 600;
}

.info-value.ready {
  color: #4ade80;
}

.info-value.not-ready {
  color: #f87171;
}

.structure-info {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
}

.structure-card {
  background: rgba(0, 0, 0, 0.3);
  border: 2px solid rgba(255, 165, 0, 0.2);
  border-radius: 8px;
  padding: 1.5rem;
  text-align: center;
  transition: border-color 0.3s ease, transform 0.3s ease;
}

.structure-card:hover {
  border-color: rgba(255, 165, 0, 0.4);
  transform: translateY(-4px);
}

.structure-card h3 {
  color: #ffa500;
  margin-bottom: 1rem;
  font-size: 1.1rem;
}

.stat {
  color: #fff;
  margin: 0.5rem 0;
  font-weight: 500;
}

.stat::before {
  content: "• ";
  color: #ffa500;
  margin-right: 0.5rem;
}

.no-data {
  color: #a78bfa;
  text-align: center;
  padding: 2rem;
  font-style: italic;
}

@media (max-width: 768px) {
  .stats-page {
    padding: 1rem;
  }

  h1 {
    font-size: 1.8rem;
    margin-bottom: 1.5rem;
  }

  .stats-section {
    padding: 1.5rem;
    margin-bottom: 2rem;
  }

  .champions-grid {
    grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  }

  .match-result {
    grid-template-columns: 1fr;
    gap: 0.5rem;
  }

  .vs-divider {
    min-height: auto;
    padding: 0.5rem 0;
  }

  .progress-info {
    grid-template-columns: 1fr;
  }

  .structure-info {
    grid-template-columns: 1fr;
  }
}
</style>
