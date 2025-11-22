<template>
  <div class="grand-final-container">
    <div class="final-header">
      <div class="header-crown">
        <CrownOutlined />
        <span class="header-title">FINAL DEL TORNEO</span>
        <CrownOutlined />
      </div>
      <div class="header-subtitle">Al Mejor de 3</div>
    </div>

    <div class="players-overview">
      <div class="player-final-card player-1">
        <div class="player-header">
          <div class="player-name-badge">
            {{ getPlayerName(match.player1) }}
          </div>
          <div class="player-record">
            <div class="record-item wins">
              <span class="record-label">Victorias</span>
              <span class="record-value">{{ player1Stats.wins }}</span>
            </div>
            <div class="record-item losses">
              <span class="record-label">Derrotas</span>
              <span class="record-value">{{ player1Stats.losses }}</span>
            </div>
          </div>
        </div>

        <div class="champions-showcase">
          <h4 class="showcase-title">Campeones Usados</h4>
          <div class="champions-used-list">
            <div
              v-for="champName in player1ChampionsUsed"
              :key="champName"
              class="champion-image-card"
              :title="champName"
            >
              <img
                :src="getChampionImage(champName)"
                :alt="champName"
                class="champ-img-large"
                @error="onImageError"
              />
            </div>
          </div>
        </div>
      </div>

      <div class="vs-divider-final">
        <div class="score-display">
          <div class="score-badge">{{ bo3Score.player1Wins }}</div>
          <div class="score-separator">-</div>
          <div class="score-badge">{{ bo3Score.player2Wins }}</div>
        </div>
        <div class="vs-circle-final">VS</div>
      </div>

      <div class="player-final-card player-2">
        <div class="player-header">
          <div class="player-name-badge">
            {{ getPlayerName(match.player2) }}
          </div>
          <div class="player-record">
            <div class="record-item wins">
              <span class="record-label">Victorias</span>
              <span class="record-value">{{ player2Stats.wins }}</span>
            </div>
            <div class="record-item losses">
              <span class="record-label">Derrotas</span>
              <span class="record-value">{{ player2Stats.losses }}</span>
            </div>
          </div>
        </div>

        <div class="champions-showcase">
          <h4 class="showcase-title">Campeones Usados</h4>
          <div class="champions-used-list">
            <div
              v-for="champName in player2ChampionsUsed"
              :key="champName"
              class="champion-image-card"
              :title="champName"
            >
              <img
                :src="getChampionImage(champName)"
                :alt="champName"
                class="champ-img-large"
                @error="onImageError"
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="bo3-section">
      <h3 class="bo3-title">
        <i class="fa-solid fa-bars" aria-hidden="true"></i> Juegos
      </h3>
      <div class="bo3-matches">
        <div
          v-for="(gameMatch, idx) in bo3Matches"
          :key="gameMatch.id"
          class="bo3-game"
          :class="{ completed: gameMatch.status === 'completed' }"
        >
          <div class="game-number">Juego {{ idx + 1 }}</div>
          <MatchCard
            :match="gameMatch"
            :players="players"
            :themes="themes"
            :champions="props.champions"
            :used-champions="usedChampionIds"
            :disabled="bo3IsFinished || !props.selectionEnabled"
            :allow-any-champions="true"
            :draft-picks="props.draftPicks"
            :draft-picks-status="props.draftPicksStatus"
            @set-winner="onSetWinner(gameMatch.id, $event as string)"
            @need-setup="onNeedSetup"
            @update-champions="
              (c1, c2) => onUpdateChampions(gameMatch.id, c1, c2)
            "
          />
        </div>
      </div>
    </div>

    <div
      v-if="
        match.winner &&
        (!bo3Matches[0] || (!bo3Matches[0].player1 && !bo3Matches[0].player2))
      "
      class="tournament-winner"
    >
      <div class="winner-crown">
        <i class="fa-solid fa-crown" aria-hidden="true"></i>
      </div>
      <h2 class="winner-name">
        ¡{{ getPlayerName(match.winner) }} Es Campeón!
      </h2>
      <div class="winner-trophy">
        <i class="fa-solid fa-trophy" aria-hidden="true"></i>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from "vue";
import { CrownOutlined } from "@ant-design/icons-vue";
import MatchCard from "./MatchCard.vue";
// FinalResults is shown as a separate page now via routing
import type { Match, Champion, Player } from "../types/index";

interface Props {
  match: Match;
  players: Map<string, string>;
  themes: Map<string, string>;
  champions?: Champion[];
  playersData: Player[];
  allMatches: Match[];
  selectionEnabled?: boolean;
  draftPicks?: Record<string, { id: string; used: boolean }[]>;
  draftPicksStatus?: Record<string, { id: string; used: boolean }[]>;
}

interface Emits {
  "set-winner": [matchId: string, playerId: string];
  "update-champions": [
    matchId: string,
    champion1: string | null,
    champion2: string | null
  ];
  "need-setup": [matchId: string];
}

import { useRouter } from "vue-router";

const props = defineProps<Props>();
const router = useRouter();
const emit = defineEmits<Emits>();

const player1Stats = computed(() => {
  const p = props.playersData.find((pl) => pl.id === props.match.player1);
  return p ? { wins: p.wins, losses: p.losses } : { wins: 0, losses: 0 };
});

const player2Stats = computed(() => {
  const p = props.playersData.find((pl) => pl.id === props.match.player2);
  return p ? { wins: p.wins, losses: p.losses } : { wins: 0, losses: 0 };
});

const player1ChampionsUsed = computed(() => {
  const p = props.playersData.find((pl) => pl.id === props.match.player1);
  return p ? p.championUsed : [];
});

const player2ChampionsUsed = computed(() => {
  const p = props.playersData.find((pl) => pl.id === props.match.player2);
  return p ? p.championUsed : [];
});

const bo3Matches = computed(() => {
  return props.allMatches.filter((m) =>
    [
      "match-grand-final",
      "match-grand-final-bo3-2",
      "match-grand-final-bo3-3",
    ].includes(m.id)
  );
});

const finalist1Id = computed(() => props.match.player1);
const finalist2Id = computed(() => props.match.player2);

const usedChampionIds = computed(() => {
  const set = new Set<string>();
  for (const m of props.allMatches) {
    if (m.champion1) set.add(m.champion1);
    if (m.champion2) set.add(m.champion2);
  }
  return Array.from(set);
});

const bo3Score = computed(() => {
  let player1Wins = 0;
  let player2Wins = 0;
  for (const match of bo3Matches.value) {
    if (match.status === "completed" && match.winner) {
      if (match.winner === finalist1Id.value) {
        player1Wins++;
      } else if (match.winner === finalist2Id.value) {
        player2Wins++;
      }
    }
  }
  return { player1Wins, player2Wins };
});

const bo3IsFinished = computed(() => {
  return bo3Score.value.player1Wins >= 2 || bo3Score.value.player2Wins >= 2;
});

const bo3Winner = computed(() => {
  if (bo3Score.value.player1Wins >= 2) return finalist1Id.value;
  if (bo3Score.value.player2Wins >= 2) return finalist2Id.value;
  return null;
});

watch(
  () => bo3Winner.value,
  (winner) => {
    if (!winner) return;

    emit("set-winner", "match-grand-final", winner);

    const current = router.currentRoute.value;
    if (current && current.name === "Final") return;

    const winnerName = getPlayerName(winner);
    const winnerUsed =
      winner === finalist1Id.value
        ? player1ChampionsUsed.value
        : player2ChampionsUsed.value;
    try {
      router.push({
        name: "Final",
        query: {
          winnerName,
          winnerUsed: JSON.stringify(winnerUsed || []),
        },
      });
    } catch (e) {
      // ignore navigation errors
    }
  }
);

const getPlayerName = (playerId: string | null): string => {
  if (!playerId) return "TBD";
  return props.players.get(playerId) || "Desconocido";
};

const getChampionImage = (champName: string | null): string => {
  if (!champName) return "";
  const champ = (props.champions || []).find(
    (c) => c.id === champName || c.name === champName
  );
  return champ?.imageUrl || "";
};

const onImageError = (event: Event) => {
  const img = event.target as HTMLImageElement;
  if (img) img.style.display = "none";
};

const onSetWinner = (matchId: string, playerId: string): void => {
  emit("set-winner", matchId, playerId);
};

const onNeedSetup = (matchId: string) => {
  emit("need-setup", matchId);
};

const onUpdateChampions = (
  matchId: string,
  champion1: string | null,
  champion2: string | null
): void => {
  emit("update-champions", matchId, champion1, champion2);
};
</script>

<style scoped>
:root {
  --primary: #0a8fff;
  --primary-light: #0fb9ff;
  --secondary: #ffa500;
  --danger: #dc3545;
  --dark: #010a13;
  --dark-light: #0a1428;
  --text: #f0f0f0;
  --text-muted: #888;
  --success: #28a745;
}

.grand-final-container {
  background: linear-gradient(180deg, #010a13 0%, #0f2438 100%);
  color: var(--text);
  padding: 30px 20px;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(10, 143, 255, 0.3);
}

.final-header {
  text-align: center;
  margin-bottom: 40px;
  animation: fadeInDown 0.6s ease;
}

.header-crown {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  font-size: 2.5em;
  color: var(--secondary);
  margin-bottom: 10px;
}

.header-title {
  font-size: 2em;
  font-weight: 900;
  background: linear-gradient(90deg, var(--primary), var(--secondary));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: 3px;
  text-transform: uppercase;
}

.header-subtitle {
  font-size: 1.3em;
  color: var(--primary-light);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 2px;
  margin-top: 10px;
}

.players-overview {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: 20px;
  margin-bottom: 40px;
  align-items: center;
}

.player-final-card {
  background: linear-gradient(135deg, #0a1428 0%, #0f2438 100%);
  border: 3px solid var(--primary);
  border-radius: 12px;
  padding: 25px;
  box-shadow: 0 6px 24px rgba(10, 143, 255, 0.25);
  transition: all 0.3s ease;
  animation: slideInFinal 0.6s ease;
}

.player-final-card.player-2 {
  animation: slideInFinal 0.6s ease 0.1s backwards;
}

.player-final-card:hover {
  border-color: var(--primary-light);
  box-shadow: 0 8px 32px rgba(10, 143, 255, 0.4);
  transform: translateY(-4px);
}

.player-header {
  margin-bottom: 20px;
  text-align: center;
}

.player-name-badge {
  font-size: 1.6em;
  font-weight: 900;
  color: var(--primary-light);
  padding: 12px 20px;
  background: rgba(10, 143, 255, 0.1);
  border: 2px solid var(--primary);
  border-radius: 8px;
  margin-bottom: 15px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.player-record {
  display: flex;
  gap: 15px;
  justify-content: center;
}

.record-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 15px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 6px;
  min-width: 100px;
}

.record-item.wins {
  border: 2px solid var(--success);
}

.record-item.losses {
  border: 2px solid var(--danger);
}

.record-label {
  font-size: 0.85em;
  color: var(--text-muted);
  font-weight: 700;
  text-transform: uppercase;
  margin-bottom: 4px;
}

.record-value {
  font-size: 2em;
  font-weight: 900;
  color: var(--text);
}

.record-item.wins .record-value {
  color: var(--success);
}

.record-item.losses .record-value {
  color: var(--danger);
}

.champions-showcase {
  margin-top: 20px;
}

.showcase-title {
  font-size: 0.95em;
  font-weight: 700;
  color: var(--primary-light);
  text-transform: uppercase;
  margin-bottom: 12px;
  text-align: center;
}

.champions-used-list {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  max-width: 100%;
}

.champion-card-small {
  background: linear-gradient(135deg, #0f2438 0%, #051a28 100%);
  border: 2px solid rgba(10, 143, 255, 0.3);
  border-radius: 6px;
  padding: 6px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 80px;
}

.champion-card-small:hover {
  border-color: var(--primary);
  background: linear-gradient(135deg, #0a3a5c 0%, #051a28 100%);
  transform: translateY(-2px);
}

.champ-img-small {
  width: 60px;
  height: 60px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid var(--primary);
}

.champ-name-small {
  font-size: 0.7em;
  font-weight: 700;
  color: var(--primary-light);
  word-break: break-word;
  line-height: 1;
}

.champion-image-card {
  background: linear-gradient(135deg, #0a1428 0%, #051a28 100%);
  border: 3px solid rgba(10, 143, 255, 0.4);
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
  aspect-ratio: 1;
  box-shadow: 0 4px 12px rgba(10, 143, 255, 0.2);
  width: 100%;
  height: 100%;
  max-width: 100px;
  min-height: 100px;
}

.champion-image-card:hover {
  border-color: var(--primary-light);
  box-shadow: 0 6px 20px rgba(10, 143, 255, 0.4);
  transform: scale(1.05);
}

.champ-img-large {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
}

.vs-divider-final {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  padding: 0 10px;
}

.score-display {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}

.score-badge {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: linear-gradient(135deg, #ffa500, #ff8c00);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2em;
  font-weight: 900;
  border: 4px solid #ffd700;
  box-shadow: 0 0 20px rgba(255, 165, 0, 0.8), 0 8px 16px rgba(0, 0, 0, 0.6);
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.5);
}

.score-separator {
  font-size: 1.5em;
  font-weight: 900;
  color: #ffd700;
  margin: 0 12px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
}

.vs-circle-final {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: linear-gradient(135deg, #0a3a5c, #051a28);
  border: 4px solid var(--secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--secondary);
  font-weight: 900;
  font-size: 1.5em;
  box-shadow: 0 8px 24px rgba(255, 165, 0, 0.3);
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%,
  100% {
    box-shadow: 0 8px 24px rgba(255, 165, 0, 0.3);
  }
  50% {
    box-shadow: 0 8px 40px rgba(255, 165, 0, 0.6);
  }
}

.bo3-section {
  margin-bottom: 40px;
}

.bo3-title {
  font-size: 1.4em;
  font-weight: 900;
  color: var(--primary-light);
  text-transform: uppercase;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 3px solid var(--primary);
  letter-spacing: 2px;
  display: flex;
  align-items: center;
  gap: 20px;
}

.bo3-score {
  font-size: 1.2em;
  background: linear-gradient(90deg, #0a8fff, #ffa500);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  font-weight: 900;
  margin-left: auto;
}

.bo3-matches {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
}

.bo3-game {
  position: relative;
  animation: slideInUp 0.6s ease;
}

.game-number {
  font-size: 0.85em;
  font-weight: 700;
  color: var(--secondary);
  text-transform: uppercase;
  margin-bottom: 8px;
  padding: 6px 12px;
  background: rgba(255, 165, 0, 0.1);
  border-left: 3px solid var(--secondary);
  border-radius: 2px;
}

.bo3-game.completed .game-number {
  background: rgba(40, 167, 69, 0.1);
  border-left-color: var(--success);
  color: var(--success);
}

.tournament-winner {
  background: linear-gradient(
    135deg,
    rgba(40, 167, 69, 0.1),
    rgba(255, 165, 0, 0.1)
  );
  border: 3px solid var(--secondary);
  border-radius: 12px;
  padding: 40px 20px;
  text-align: center;
  animation: slideInUp 0.8s ease;
}

.winner-crown {
  font-size: 3em;
  color: var(--secondary);
  margin-bottom: 15px;
  animation: bounce 1s infinite;
}

@keyframes bounce {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-10px);
  }
}

.winner-name {
  font-size: 2.2em;
  font-weight: 900;
  color: var(--secondary);
  margin-bottom: 15px;
  text-transform: uppercase;
  letter-spacing: 2px;
}

.bo3-final-score {
  font-size: 1.3em;
  font-weight: 700;
  color: var(--primary-light);
  margin-bottom: 15px;
  padding: 10px 20px;
  background: rgba(10, 143, 255, 0.2);
  border: 2px solid var(--primary);
  border-radius: 6px;
  display: inline-block;
}

.winner-trophy {
  font-size: 2.5em;
  color: var(--secondary);
  animation: spin 3s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes fadeInDown {
  from {
    opacity: 0;
    transform: translateY(-30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes slideInFinal {
  from {
    opacity: 0;
    transform: translateX(-40px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.player-2 {
  animation-name: slideInFinalRight;
}

@keyframes slideInFinalRight {
  from {
    opacity: 0;
    transform: translateX(40px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes slideInUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 1024px) {
  .players-overview {
    grid-template-columns: 1fr;
    gap: 30px;
  }

  .vs-divider-final {
    display: flex;
    justify-content: center;
    padding: 20px 0;
    order: 2;
  }

  .vs-circle-final {
    width: 80px;
    height: 80px;
    font-size: 1.2em;
  }

  .player-final-card {
    order: 1;
  }

  .player-final-card.player-2 {
    order: 3;
  }
}

@media (max-width: 768px) {
  .grand-final-container {
    padding: 20px 10px;
  }

  .final-header {
    margin-bottom: 30px;
  }

  .header-crown {
    font-size: 1.8em;
    gap: 10px;
  }

  .header-title {
    font-size: 1.4em;
    letter-spacing: 1px;
  }

  .header-subtitle {
    font-size: 1em;
  }

  .player-final-card {
    padding: 15px;
  }

  .player-name-badge {
    font-size: 1.3em;
  }

  .player-record {
    flex-direction: column;
    gap: 10px;
  }

  .champions-used-list {
    grid-template-columns: repeat(3, 1fr);
  }

  .bo3-matches {
    grid-template-columns: 1fr;
  }

  .winner-name {
    font-size: 1.5em;
  }

  .winner-crown {
    font-size: 2em;
  }
}
</style>
