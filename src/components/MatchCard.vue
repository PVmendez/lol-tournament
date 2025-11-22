<template>
  <div
    class="match-card"
    :class="{ 'match-completed': match.status === 'completed' }"
  >
    <div class="match-header">
      <span class="bracket-label" :class="match.bracket">
        {{ match.bracket === "winner" ? "W" : "L" }} R{{ match.round }}
      </span>
      <span class="match-status">{{ statusLabel }}</span>
    </div>
    <div
      class="player-slot"
      :class="{ winner: match.winner === match.player1 }"
    >
      <div class="player-info">
        <span class="player-name">{{ getPlayerName(match.player1) }}</span>
        <div v-if="match.champion1" class="champion-display">
          <img
            :src="getChampionImage(match.champion1)"
            :alt="match.champion1"
            class="match-champion-img"
            @error="onChampionImgError"
          />
          <span
            v-if="!getChampionImage(match.champion1)"
            class="champion-badge"
            >{{ match.champion1 }}</span
          >
        </div>
      </div>
      <div class="score">
        <i
          v-if="match.winner === match.player1"
          class="fa-solid fa-check"
          aria-hidden="true"
        ></i>
      </div>
    </div>

    <div class="match-divider"></div>

    <div
      class="player-slot"
      :class="{ winner: match.winner === match.player2 }"
    >
      <div class="player-info">
        <span class="player-name">{{ getPlayerName(match.player2) }}</span>
        <div v-if="match.champion2" class="champion-display">
          <img
            :src="getChampionImage(match.champion2)"
            :alt="match.champion2"
            class="match-champion-img"
            @error="onChampionImgError"
          />
          <span
            v-if="!getChampionImage(match.champion2)"
            class="champion-badge"
            >{{ match.champion2 }}</span
          >
        </div>
      </div>
      <div class="score">
        <i
          v-if="match.winner === match.player2"
          class="fa-solid fa-check"
          aria-hidden="true"
        ></i>
      </div>
    </div>

    <div v-if="match.status !== 'completed'" class="actions">
      <button
        v-if="match.player1"
        :class="['btn', 'btn-winner']"
        :disabled="!canSetWinner"
        @click="canSetWinner && $emit('set-winner', match.player1)"
        :title="
          canSetWinner
            ? 'Marcar como ganador'
            : 'No disponible: ambos jugadores y campeones deben estar seleccionados'
        "
      >
        {{ getPlayerName(match.player1)?.split(" ")[0] }} Gana
      </button>
      <button
        v-if="match.player2"
        :class="['btn', 'btn-winner']"
        :disabled="!canSetWinner"
        @click="canSetWinner && $emit('set-winner', match.player2)"
        :title="
          canSetWinner
            ? 'Marcar como ganador'
            : 'No disponible: ambos jugadores y campeones deben estar seleccionados'
        "
      >
        {{ getPlayerName(match.player2)?.split(" ")[0] }} Gana
      </button>
    </div>

    <button
      v-if="match.player1 || match.player2"
      class="btn btn-edit"
      :class="{ disabled: props.disabled }"
      :aria-disabled="props.disabled"
      @click.stop="openChampionModal"
      title="Seleccionar campeones"
    >
      <i class="fa-solid fa-gamepad"></i>
      <span class="visually-hidden">Seleccionar campeones</span>
    </button>

    <teleport to="body">
      <div
        v-if="showChampionModal"
        class="champion-modal"
        @click.self="closeChampionModal"
      >
        <div class="modal-content" @click.stop>
          <button
            class="modal-close"
            @click.stop="closeChampionModal"
            aria-label="Cerrar"
          >
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
          <h3 class="modal-title">Seleccionar Campeones</h3>

          <div class="vs-layout">
            <div
              v-if="match.player1"
              class="champion-selector vs-side left-side"
            >
              <label class="player-label">{{
                getPlayerName(match.player1)
              }}</label>

              <div v-if="showSelector1">
                <ChampionSelector
                  :champions="props.champions || []"
                  :used-champions="usedChampionIds"
                  :disabled-champions="disabledForSelector1"
                  :compact="true"
                  :lock-filters="true"
                  :allowed-champion-ids="allowedChampionIdsForPlayer1"
                  @select-champion="onSelectChampion1"
                />
              </div>
              <div
                v-else
                class="selected-image"
                @click.stop="showSelector1 = true"
                title="Cambiar campeón"
              >
                <img
                  :src="selectedChampion1?.imageUrl || ''"
                  :alt="editedChampion1"
                />
              </div>
              <div v-if="editedChampion1" class="selected-now">
                Seleccionado: {{ editedChampion1 }}
              </div>
            </div>

            <div class="vs-divider" aria-hidden="true">
              <div class="vs-circle">VS</div>
            </div>

            <div
              v-if="match.player2"
              class="champion-selector vs-side right-side"
            >
              <label class="player-label">{{
                getPlayerName(match.player2)
              }}</label>

              <div v-if="showSelector2">
                <ChampionSelector
                  :champions="props.champions || []"
                  :used-champions="usedChampionIds"
                  :disabled-champions="disabledForSelector2"
                  :compact="true"
                  :lock-filters="true"
                  :allowed-champion-ids="allowedChampionIdsForPlayer2"
                  @select-champion="onSelectChampion2"
                />
              </div>
              <div
                v-else
                class="selected-image"
                @click.stop="showSelector2 = true"
                title="Cambiar campeón"
              >
                <img
                  :src="selectedChampion2?.imageUrl || ''"
                  :alt="editedChampion2"
                />
              </div>
              <div v-if="editedChampion2" class="selected-now">
                Seleccionado: {{ editedChampion2 }}
              </div>
            </div>
          </div>

          <div class="modal-actions">
            <button class="btn btn-primary" @click="saveChampions">
              Guardar
            </button>
            <button class="btn btn-secondary" @click.stop="closeChampionModal">
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import type { Match, Champion } from "../types/index";
import ChampionSelector from "./ChampionSelector.vue";

interface Props {
  match: Match;
  players: Map<string, string>;
  themes: Map<string, string>;
  champions?: Champion[];
  usedChampions?: string[];
  disabled?: boolean;
  draftPicks?: Record<string, { id: string; used: boolean }[]>;
  draftPicksStatus?: Record<string, { id: string; used: boolean }[]>;
  allowAnyChampions?: boolean;
}

interface Emits {
  "set-winner": [playerId: string];
  "update-champions": [champion1: string | null, champion2: string | null];
  "need-setup": [matchId: string];
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const showChampionModal = ref(false);
const editedChampion1 = ref(props.match.champion1 || "");
const editedChampion2 = ref(props.match.champion2 || "");
const selectedChampion1 = ref<Champion | null>(
  (props.champions || []).find((c) => c.name === props.match.champion1) || null
);
const selectedChampion2 = ref<Champion | null>(
  (props.champions || []).find((c) => c.name === props.match.champion2) || null
);
const showSelector1 = ref(true);
const showSelector2 = ref(true);

watch(
  () => showChampionModal.value,
  (open) => {
    if (open) {
      editedChampion1.value = props.match.champion1 || "";
      editedChampion2.value = props.match.champion2 || "";
    }
  }
);

const usedChampionIds = computed(() => {
  const used = props.usedChampions || [];
  const list: string[] = [];
  for (const u of used) {
    const found = (props.champions || []).find(
      (c) => c.id === u || c.name === u
    );
    if (found) list.push(found.id);
    else list.push(u);
  }
  return list;
});

const onSelectChampion1 = (c: Champion) => {
  editedChampion1.value = c.name;
  selectedChampion1.value = c;
  showSelector1.value = false;
};

const onSelectChampion2 = (c: Champion) => {
  editedChampion2.value = c.name;
  selectedChampion2.value = c;
  showSelector2.value = false;
};

const disabledForSelector1 = computed(() => {
  const set = new Set<string>(usedChampionIds.value || []);
  // Add per-player used picks unless this match allows any champions (final)
  if (!props.allowAnyChampions) {
    const _picks1 =
      props.match.player1 && props.draftPicksStatus
        ? props.draftPicksStatus[props.match.player1] || []
        : [];
    for (const p of _picks1) {
      if (p && p.used) set.add(p.id);
    }
  }
  const otherVal = editedChampion2.value || props.match.champion2;
  const otherChamp = getChampionByNameOrId(otherVal);
  if (otherChamp && otherChamp.id) set.add(otherChamp.id);
  const selfVal = editedChampion1.value || props.match.champion1;
  const selfChamp = getChampionByNameOrId(selfVal);
  if (selfChamp && selfChamp.id) set.delete(selfChamp.id);
  return Array.from(set);
});

const disabledForSelector2 = computed(() => {
  const set = new Set<string>(usedChampionIds.value || []);
  // Add per-player used picks unless this match allows any champions (final)
  if (!props.allowAnyChampions) {
    const _picks2 =
      props.match.player2 && props.draftPicksStatus
        ? props.draftPicksStatus[props.match.player2] || []
        : [];
    for (const p of _picks2) {
      if (p && p.used) set.add(p.id);
    }
  }
  const otherVal = editedChampion1.value || props.match.champion1;
  const otherChamp = getChampionByNameOrId(otherVal);
  if (otherChamp && otherChamp.id) set.add(otherChamp.id);
  const selfVal = editedChampion2.value || props.match.champion2;
  const selfChamp = getChampionByNameOrId(selfVal);
  if (selfChamp && selfChamp.id) set.delete(selfChamp.id);
  return Array.from(set);
});

const allowedChampionIdsForPlayer1 = computed<string[] | undefined>(() => {
  if (props.allowAnyChampions) return undefined;
  if (!props.match.player1) return [];
  const picks = props.draftPicksStatus?.[props.match.player1] || [];
  return (picks || []).map((p) => p.id);
});

const allowedChampionIdsForPlayer2 = computed<string[] | undefined>(() => {
  if (props.allowAnyChampions) return undefined;
  if (!props.match.player2) return [];
  const picks = props.draftPicksStatus?.[props.match.player2] || [];
  return (picks || []).map((p) => p.id);
});

const statusLabel = computed(() => {
  switch (props.match.status) {
    case "pending":
      return "Pendiente";
    case "in-progress":
      return "En progreso";
    case "completed":
      return "Completado";
    default:
      return "";
  }
});

const canSetWinner = computed(() => {
  const m = props.match;
  return !!(
    m.player1 &&
    m.player2 &&
    m.champion1 &&
    m.champion2 &&
    m.player1 !== null &&
    m.player2 !== null
  );
});

const getPlayerName = (playerId: string | null): string => {
  if (!playerId) return "TBD";
  return props.players.get(playerId) || "Desconocido";
};

const getChampionByNameOrId = (val: string | null) => {
  if (!val) return null;
  return (
    (props.champions || []).find((c) => c.id === val || c.name === val) || null
  );
};

const getChampionImage = (val: string | null): string => {
  const c = getChampionByNameOrId(val);
  return c?.imageUrl || "";
};

const onChampionImgError = (event: Event) => {
  const img = event.target as HTMLImageElement;
  if (img) img.style.display = "none";
};

const saveChampions = () => {
  emit(
    "update-champions",
    editedChampion1.value || null,
    editedChampion2.value || null
  );
  showChampionModal.value = false;
};

const openChampionModal = () => {
  if (props.disabled) {
    emit("need-setup", props.match.id);
    return;
  }
  editedChampion1.value = props.match.champion1 || "";
  editedChampion2.value = props.match.champion2 || "";
  showChampionModal.value = true;
};

const closeChampionModal = () => {
  showChampionModal.value = false;
};
</script>

<style scoped>
.match-card {
  background: linear-gradient(135deg, #0a1428 0%, #0f2438 100%);
  border: 2px solid #0a8fff;
  border-radius: 8px;
  padding: 12px;
  min-width: 240px;
  box-shadow: 0 4px 15px rgba(10, 143, 255, 0.2);
  transition: all 0.3s ease;
}

.match-card:hover {
  border-color: #0fb9ff;
  box-shadow: 0 6px 20px rgba(10, 143, 255, 0.4);
  transform: translateY(-2px);
}

.match-card.match-completed {
  border-color: #28a745;
  box-shadow: 0 4px 15px rgba(40, 167, 69, 0.2);
}

.match-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  font-size: 0.85em;
  color: #0a8fff;
  font-weight: bold;
}

.bracket-label {
  padding: 2px 8px;
  background: #0a3a5c;
  border-radius: 4px;
  font-weight: bold;
}

.bracket-label.winner {
  color: #0a8fff;
  border: 1px solid #0a8fff;
}

.bracket-label.loser {
  color: #ffa500;
  border: 1px solid #ffa500;
}

.match-status {
  font-size: 0.8em;
  color: #888;
}

.theme-badge {
  background: #0a3a5c;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 0.85em;
  color: #0a8fff;
  margin-bottom: 8px;
  text-align: center;
}

.player-slot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px;
  background: #0f2438;
  border-radius: 4px;
  margin-bottom: 8px;
  transition: all 0.3s ease;
}

.player-slot.winner {
  background: rgba(40, 167, 69, 0.2);
  border-left: 3px solid #28a745;
}

.player-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.player-name {
  font-weight: bold;
  color: #f0f0f0;
  font-size: 0.9em;
}

.champion-badge {
  font-size: 0.8em;
  color: #0a8fff;
  padding: 2px 6px;
  background: #0a3a5c;
  border-radius: 3px;
  width: fit-content;
}

.score {
  font-size: 1.2em;
  color: #28a745;
  font-weight: bold;
}

.match-divider {
  height: 1px;
  background: #0a3a5c;
  margin: 6px 0;
}

.actions {
  display: flex;
  gap: 6px;
  margin-top: 8px;
  flex-wrap: wrap;
}

.btn {
  padding: 6px 10px;
  border: 1px solid #0a8fff;
  background: #0a1428;
  color: #0a8fff;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.85em;
  font-weight: bold;
  transition: all 0.3s ease;
  flex: 1;
  min-width: 100px;
}

.btn:hover {
  background: #0a3a5c;
  border-color: #0fb9ff;
  color: #0fb9ff;
}

.btn-winner {
  border-color: #28a745;
  color: #28a745;
  flex: 1;
}

.btn-winner:hover {
  background: rgba(40, 167, 69, 0.1);
  border-color: #28a745;
  color: #28a745;
}

.btn-edit {
  width: 100%;
  border-color: #ffa500;
  color: #ffa500;
  margin-top: 8px;
}

.btn-edit.disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.btn-edit:hover {
  background: rgba(255, 165, 0, 0.1);
  border-color: #ffa500;
  color: #ffa500;
}

.champion-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 99999;
}

.modal-content {
  background: #0a1428;
  border: 2px solid #0a8fff;
  border-radius: 8px;
  padding: 20px;
  max-width: 960px;
  width: 96%;
  position: relative;
}

.modal-close {
  position: absolute;
  top: 10px;
  right: 10px;
  background: none;
  border: none;
  color: #0a8fff;
  font-size: 1.5em;
  cursor: pointer;
  transition: all 0.3s ease;
}

.modal-close:hover {
  color: #0fb9ff;
}

.modal-content h3 {
  color: #0a8fff;
  margin-bottom: 15px;
}

.champion-selector {
  margin-bottom: 15px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.vs-layout {
  display: flex;
  align-items: stretch;
  gap: 20px;
}

.vs-side {
  flex: 1 1 0;
  min-width: 260px;
}

.left-side {
  align-items: flex-end;
}
.right-side {
  align-items: flex-start;
}

.left-side .player-label {
  text-align: right;
}
.right-side .player-label {
  text-align: left;
}

.left-side .champions-selector.compact {
  margin-left: auto;
  margin-right: 0;
}
.right-side .champions-selector.compact {
  margin-right: auto;
  margin-left: 0;
}

.left-side .selected-image {
  align-self: flex-end;
}
.right-side .selected-image {
  align-self: flex-start;
}

.vs-divider {
  width: 90px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.vs-circle {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: linear-gradient(135deg, #0a3a5c, #051a28);
  border: 3px solid #0fb9ff;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #0fb9ff;
  font-weight: 900;
  font-size: 1.1em;
  box-shadow: 0 6px 18px rgba(10, 185, 255, 0.12);
}

.player-label {
  font-weight: 800;
  color: #0fb9ff;
  margin-bottom: 6px;
}

.selected-now {
  margin-top: 6px;
  color: #0fb9ff;
  font-weight: bold;
}

.champion-display {
  display: flex;
  align-items: center;
  gap: 8px;
}

.match-champion-img {
  width: 48px;
  height: 48px;
  object-fit: cover;
  border-radius: 6px;
  border: 2px solid rgba(10, 143, 255, 0.12);
}

.champion-selector label {
  display: block;
  color: #f0f0f0;
  font-weight: bold;
  margin-bottom: 5px;
}

.champion-input {
  width: 100%;
  padding: 8px;
  background: #0f2438;
  border: 1px solid #0a8fff;
  border-radius: 4px;
  color: #f0f0f0;
  font-size: 0.95em;
}

.champion-input:focus {
  outline: none;
  border-color: #0fb9ff;
  box-shadow: 0 0 8px rgba(10, 185, 255, 0.5);
}

.modal-actions {
  display: flex;
  gap: 10px;
  margin-top: 20px;
}

.btn-primary {
  flex: 1;
  border-color: #0a8fff;
  color: #0a8fff;
}

.btn-primary:hover {
  background: #0a3a5c;
}

.btn-secondary {
  flex: 1;
  border-color: #666;
  color: #999;
}

.btn-secondary:hover {
  border-color: #999;
  color: #ccc;
}
</style>

<style scoped>
@media (max-width: 768px) {
  .modal-content {
    padding: 14px;
    max-width: 96%;
    width: 96%;
    position: relative;
  }

  .vs-layout {
    flex-direction: column;
  }
}
</style>
