<template>
  <div class="bracket-container">
    <div v-if="(props.phase ?? 1) === 1" class="bracket-section winner-bracket">
      <div class="bracket-title"><TrophyOutlined /> Winner Bracket</div>
      <div class="matches-grid">
        <div v-for="round in 3" :key="`wb-${round}`" class="round-column">
          <div class="round-label">Ronda {{ round }}</div>
          <div class="matches-column">
            <div
              v-for="match in getMatchesByRoundAndBracket('winner', round)"
              :key="match.id"
              class="match-wrapper"
            >
              <MatchCard
                :match="match"
                :players="players"
                :themes="themes"
                :champions="props.champions"
                :used-champions="usedChampions()"
                :disabled="!props.selectionEnabled"
                :draft-picks="props.draftPicks"
                :draft-picks-status="props.draftPicksStatus"
                @set-winner="onSetWinner(match.id, $event as string)"
                @need-setup="onNeedSetup"
                @update-champions="
                  (c1, c2) => onUpdateChampions(match.id, c1, c2)
                "
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="(props.phase ?? 1) === 1" class="bracket-section loser-bracket">
      <div class="bracket-title"><SwapOutlined /> Loser Bracket</div>
      <div class="matches-grid">
        <div v-for="round in 3" :key="`lb-${round}`" class="round-column">
          <div class="round-label">Ronda {{ round }}</div>
          <div class="matches-column">
            <div
              v-for="match in getMatchesByRoundAndBracket('loser', round)"
              :key="match.id"
              class="match-wrapper"
            >
              <MatchCard
                :match="match"
                :players="players"
                :themes="themes"
                :champions="props.champions"
                :used-champions="usedChampions()"
                :disabled="!props.selectionEnabled"
                :draft-picks="props.draftPicks"
                :draft-picks-status="props.draftPicksStatus"
                @set-winner="onSetWinner(match.id, $event as string)"
                @need-setup="onNeedSetup"
                @update-champions="
                  (c1, c2) => onUpdateChampions(match.id, c1, c2)
                "
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="
        (props.phase ?? 1) === 1 &&
        qualifierMatch &&
        qualifierMatch.player1 &&
        qualifierMatch.player2
      "
      class="bracket-section grand-final-qualifier"
    >
      <div class="bracket-title"><SwapOutlined /> Grand Final Qualifier</div>
      <div class="grand-final-match">
        <MatchCard
          :match="qualifierMatch"
          :players="players"
          :themes="themes"
          :champions="props.champions"
          :used-champions="usedChampions()"
          :disabled="!props.selectionEnabled"
          :draft-picks="props.draftPicks"
          :draft-picks-status="props.draftPicksStatus"
          @set-winner="onSetWinner(qualifierMatch!.id, $event as string)"
          @need-setup="onNeedSetup"
          @update-champions="
            (c1, c2) => onUpdateChampions(qualifierMatch!.id, c1, c2)
          "
        />
      </div>
    </div>

    <div v-if="(props.phase ?? 1) === 2" class="bracket-section grand-final">
      <div class="bracket-title"><CrownOutlined /> Grand Final</div>
      <div class="grand-final-match">
        <MatchCard
          v-for="match in getMatchesByRoundAndBracket('winner', 4)"
          :key="match.id"
          :match="match"
          :players="players"
          :themes="themes"
          :champions="props.champions"
          :used-champions="usedChampions()"
          :disabled="!props.selectionEnabled"
          :draft-picks="props.draftPicks"
          :draft-picks-status="props.draftPicksStatus"
          :allow-any-champions="true"
          @set-winner="onSetWinner(match.id, $event as string)"
          @need-setup="onNeedSetup"
          @update-champions="(c1, c2) => onUpdateChampions(match.id, c1, c2)"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import MatchCard from "./MatchCard.vue";
import {
  TrophyOutlined,
  SwapOutlined,
  CrownOutlined,
} from "@ant-design/icons-vue";
import type { Match, Champion } from "../types/index";

interface Props {
  matches: Match[];
  players: Map<string, string>;
  themes: Map<string, string>;
  champions: Champion[];
  selectionEnabled?: boolean;
  draftPicks?: Record<string, { id: string; used: boolean }[]>;
  draftPicksStatus?: Record<string, { id: string; used: boolean }[]>;
  phase?: number;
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

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const qualifierMatch = computed(() => {
  return props.matches.find((m) => m.id === "match-grand-final-qualifier");
});

const getMatchesByRoundAndBracket = (
  bracket: "winner" | "loser",
  round: number
): Match[] => {
  return props.matches.filter(
    (m) => m.bracket === bracket && m.round === round
  );
};

const usedChampions = (): string[] => {
  const set = new Set<string>();
  for (const m of props.matches) {
    if (!m) continue;
    if (m.champion1) set.add(m.champion1);
    if (m.champion2) set.add(m.champion2);
  }
  return Array.from(set);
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
.bracket-container {
  display: flex;
  flex-direction: column;
  gap: 30px;
  padding: 20px;
}

.bracket-section {
  background: linear-gradient(135deg, #010a13 0%, #0a1428 100%);
  border: 2px solid #0a8fff;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 4px 20px rgba(10, 143, 255, 0.15);
}

.bracket-section.loser-bracket {
  border-color: #ffa500;
  box-shadow: 0 4px 20px rgba(255, 165, 0, 0.1);
}

.bracket-title {
  font-size: 1.3em;
  font-weight: bold;
  color: #0a8fff;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 2px solid #0a3a5c;
}

.bracket-section.loser-bracket .bracket-title {
  color: #ffa500;
  border-bottom-color: #4d5600;
}

.matches-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 30px;
  overflow-x: auto;
  padding: 10px 0;
}

.round-column {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 270px;
}

.round-label {
  text-align: center;
  color: #0a8fff;
  font-weight: bold;
  font-size: 0.95em;
  padding: 8px;
  background: #0a3a5c;
  border-radius: 4px;
  margin-bottom: 10px;
}

.matches-column {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.match-wrapper {
  animation: slideIn 0.3s ease;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.grand-final {
  display: flex;
  justify-content: center;
  padding: 30px;
}

.grand-final-match {
  max-width: 300px;
  width: 100%;
}

@media (max-width: 1024px) {
  .bracket-container {
    gap: 20px;
    padding: 10px;
  }

  .bracket-section {
    padding: 15px;
  }

  .matches-grid {
    gap: 20px;
  }

  .round-column {
    min-width: 240px;
  }
}

@media (max-width: 768px) {
  .bracket-container {
    gap: 15px;
    padding: 5px;
  }

  .bracket-section {
    padding: 10px;
  }

  .bracket-title {
    font-size: 1.1em;
  }

  .matches-grid {
    grid-template-columns: 1fr;
  }
}
</style>
