<script setup lang="ts">
import { ref, watch, computed } from "vue";
import { draftStore } from "../stores/draftStore";
import PlayerPanel from "./PlayerPanel.vue";
import RevealCard from "./RevealCard.vue";
import { useRouter } from "vue-router";
import ChampionCard from "./ChampionCard.vue";

const store = draftStore;
const router = useRouter();
const isRevealing = ref(false);
const loadingImages = ref(false);

const availableList = computed(() => store.availableChampions.value);
const currentPlayerName = computed(() => {
  const id = store.currentPlayerId.value;
  return id ? store.getPlayerById(id)?.name || "—" : "—";
});
const canSelect = computed(
  () =>
    !!store.state.players.length &&
    !store.state.completed &&
    !!store.currentPlayerId.value &&
    !loadingImages.value
);

const search = ref("");
const filteredAvailable = computed(() => {
  const q = (search.value || "").toLowerCase().trim();
  if (!q) return availableList.value;
  return availableList.value.filter((c) => c.name.toLowerCase().includes(q));
});

async function start() {
  loadingImages.value = true;
  try {
    await store.startDraft();
  } finally {
    loadingImages.value = false;
  }
}

function draftChampionRandom() {
  if (store.state.completed) return;
  isRevealing.value = true;
  store.pickRandomChampionForCurrentPlayer();
  setTimeout(() => (isRevealing.value = false), 1400);
}

function handleSelectChampion(id: string) {
  if (store.state.completed) return;
  const current = store.currentPlayerId.value;
  if (!current) {
    console.warn("Inicia el draft primero para seleccionar campeones.");
    return;
  }
  if (!canSelect.value) return;
  isRevealing.value = true;
  store.pickChampionForCurrentPlayer(id);
  setTimeout(() => (isRevealing.value = false), 1400);
}

watch(
  () => store.summary.value.completed,
  (v) => {
    if (v) {
      // navigate to the Final page to show draft/final results as a standalone page
      try {
        router.push({ name: "DraftFinal" });
      } catch (e) {
        // ignore
      }
    }
  }
);
</script>

<template>
  <div class="draft-container">
    <div
      v-if="loadingImages"
      class="loading-overlay"
      role="status"
      aria-live="polite"
    >
      <div class="loading-inner">
        <div class="spinner" aria-hidden="true"></div>
        <div class="loading-text">Cargando imágenes…</div>
      </div>
    </div>
    <div class="left-panel">
      <div class="panel-header">
        Ronda {{ store.state.currentRound }} / {{ store.state.totalRounds }}
      </div>
      <PlayerPanel
        :players="store.state.players"
        :order="store.state.roundOrder"
        :current="store.currentPlayerId.value"
      />
    </div>

    <div class="center-panel">
      <div class="center-inner">
        <div class="controls">
          <button class="start-btn" :disabled="loadingImages" @click="start">
            <span v-if="!loadingImages">Iniciar draft</span>
            <span v-else>Cargando imágenes…</span>
          </button>
          <button
            class="draft-btn"
            :disabled="
              store.state.completed ||
              !store.state.players.length ||
              loadingImages
            "
            @click="draftChampionRandom"
          >
            Draft (Aleatorio)
          </button>
        </div>

        <div class="current-player">Actual: {{ currentPlayerName }}</div>

        <RevealCard
          :champion="store.state.lastRevealed"
          :revealing="isRevealing"
        />

        <div class="search-row">
          <input
            v-model="search"
            class="search-input"
            placeholder="Buscar campeones por nombre..."
          />
          <button class="clear-btn" v-if="search" @click="search = ''">
            Limpiar
          </button>
        </div>

        <div class="available-grid">
          <div v-if="filteredAvailable.length === 0" class="no-results">
            No se encontraron campeones
          </div>
          <div
            v-else
            v-for="c in filteredAvailable"
            :key="c.id"
            class="available-item"
          >
            <ChampionCard
              :champion="c"
              :clickable="canSelect"
              @select="handleSelectChampion"
            />
          </div>
        </div>
        <div
          class="hint"
          style="margin-top: 8px; color: var(--text-muted); font-size: 0.9em"
        >
          Pulsa "Iniciar draft" para iniciar. Luego haz click en una carta para
          asignarla al jugador actual. También puedes usar "Draft (Aleatorio)".
        </div>
      </div>
    </div>

    <div class="right-panel">
      <div class="panel-header">Selecciones</div>
      <div class="players-picks">
        <div v-for="p in store.state.players" :key="p.id" class="player-picks">
          <div class="player-name">{{ p.name }} ({{ p.picks.length }})</div>
          <div class="picks-list">
            <ChampionCard
              v-for="c in p.picks"
              :key="c.id"
              :champion="c"
              small
            />
          </div>
        </div>
      </div>
    </div>

    <!-- FinalResults moved to its own page; navigation occurs when draft completes -->
  </div>
</template>

<style scoped>
.draft-container {
  display: grid;
  grid-template-columns: 260px 1fr 320px;
  gap: 18px;
  padding: 18px;
  height: calc(100vh - 36px);
  position: relative; /* make overlay absolute positioning relative to this container */
  overflow: hidden; /* prevent the whole page from scrolling — each panel scrolls internally */
}
.left-panel,
.right-panel {
  background: linear-gradient(
    180deg,
    rgba(10, 14, 24, 0.8),
    rgba(8, 14, 26, 0.6)
  );
  border-radius: 10px;
  padding: 14px;
  box-shadow: 0 6px 30px rgba(0, 0, 0, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.03);
  display: flex;
  flex-direction: column;
}
.center-panel {
  display: flex;
  align-items: center;
  justify-content: center;
}
.center-inner {
  width: 720px;
  max-height: calc(100vh - 220px);
  background: linear-gradient(
    180deg,
    rgba(6, 6, 8, 0.5),
    rgba(16, 12, 12, 0.3)
  );
  border-radius: 16px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  overflow: auto;
}
.controls {
  display: flex;
  gap: 12px;
  margin-bottom: 12px;
}
.start-btn,
.draft-btn {
  background: linear-gradient(90deg, var(--primary), var(--primary-light));
  color: var(--dark);
  border: none;
  padding: 8px 14px;
  border-radius: 8px;
  font-weight: 700;
  cursor: pointer;
}
.draft-btn[disabled] {
  opacity: 0.5;
  cursor: not-allowed;
}
.panel-header {
  font-weight: 700;
  margin-bottom: 12px;
  color: var(--secondary);
}
.players-picks {
  overflow: auto;
  max-height: calc(100vh - 220px);
}
.player-picks {
  margin-bottom: 14px;
}
.player-name {
  font-weight: 600;
  margin-bottom: 6px;
}
.picks-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.current-player {
  font-weight: 700;
  color: var(--primary);
  margin-bottom: 8px;
}
.available-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
  max-height: 300px;
  overflow: auto;
  width: 100%;
  padding: 6px;
}
.available-item {
  width: calc(33.333% - 8px);
}

.search-row {
  display: flex;
  gap: 8px;
  align-items: center;
  width: 100%;
  margin-top: 12px;
}
.search-input {
  flex: 1;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(0, 0, 0, 0.4);
  color: var(--text);
}
.clear-btn {
  padding: 8px 10px;
  border-radius: 8px;
  border: none;
  background: rgba(255, 255, 255, 0.04);
  color: var(--text);
  cursor: pointer;
}
.no-results {
  color: var(--text-muted);
  padding: 12px;
}

.loading-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(2, 6, 10, 0.6),
    rgba(2, 6, 10, 0.85)
  );
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 60;
}
.loading-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 18px;
}
.spinner {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  border: 6px solid rgba(255, 255, 255, 0.08);
  border-top-color: var(--primary);
  animation: spin 1s linear infinite;
}
.loading-text {
  color: var(--text);
  font-weight: 700;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
