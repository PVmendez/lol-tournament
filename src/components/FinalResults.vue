<script setup lang="ts">
import { draftStore } from "../stores/draftStore";
import ChampionCard from "./ChampionCard.vue";
import RevealCard from "./RevealCard.vue";
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import gsap from "gsap";

const store = draftStore;
const championsPool = computed(() => draftStore.availableChampions.value || []);

function resolvePickToChampion(pick: any) {
  if (!pick) return null;
  // if it's already a full champion object (has name), return as-is
  if (pick.name || pick.imageUrl) return pick;
  const id = (pick.id || pick).toString();
  const lower = id.toLowerCase();
  const pool = championsPool.value || [];
  const found =
    pool.find((c: any) => (c.id || "").toLowerCase() === lower) ||
    pool.find((c: any) => (c.name || "").toLowerCase() === lower) ||
    null;
  if (found) return found;
  return { id, name: id, imageUrl: "" };
}
const router = useRouter();

const props = defineProps<{
  winnerName?: string | null;
  winnerChamps?: { id: string; name: string; imageUrl?: string }[] | null;
  matchDetails?: {
    matchId: string;
    round: number;
    opponentName: string;
    winnerChampion: { id: string; name: string; imageUrl?: string } | null;
    opponentChampion: { id: string; name: string; imageUrl?: string } | null;
    result: string;
    status: string;
  }[];
  winnerStats?: {
    wins: number;
    losses: number;
    matches: number;
    uniqueOpponents: number;
  } | null;
}>();

const winnerStats = computed(
  () =>
    props.winnerStats ?? { wins: 0, losses: 0, matches: 0, uniqueOpponents: 0 }
);

// safe default for match details so template can iterate without guards
const safeMatchDetails = computed(() => props.matchDetails ?? []);

const selected = ref<{ playerId: string; champId: string } | null>(null);
const pendingSwap = ref<{
  a: { playerId: string; champId: string };
  b: { playerId: string; champId: string };
} | null>(null);
const swapMessage = ref<string | null>(null);

const selectedPlayerName = computed(() => {
  if (!selected.value) return "";
  return (
    store.state.players.find((p) => p.id === selected.value!.playerId)?.name ||
    ""
  );
});
const pendingAChampion = computed(() => {
  if (!pendingSwap.value) return null;
  const pick =
    store.state.players
      .find((p) => p.id === pendingSwap.value!.a.playerId)
      ?.picks.find((pc) => pc.id === pendingSwap.value!.a.champId) || null;
  return pick ? resolvePickToChampion(pick) : null;
});

const pendingBChampion = computed(() => {
  if (!pendingSwap.value) return null;
  const pick =
    store.state.players
      .find((p) => p.id === pendingSwap.value!.b.playerId)
      ?.picks.find((pc) => pc.id === pendingSwap.value!.b.champId) || null;
  return pick ? resolvePickToChampion(pick) : null;
});

const pendingAPlayerName = computed(() => {
  if (!pendingSwap.value) return "";
  return (
    store.state.players.find((p) => p.id === pendingSwap.value!.a.playerId)
      ?.name || ""
  );
});

const pendingBPlayerName = computed(() => {
  if (!pendingSwap.value) return "";
  return (
    store.state.players.find((p) => p.id === pendingSwap.value!.b.playerId)
      ?.name || ""
  );
});

function clearMessageLater() {
  if (!swapMessage.value) return;
  setTimeout(() => (swapMessage.value = null), 1800);
}

function onChampionClick(playerId: string, champId: string) {
  if (!selected.value) {
    selected.value = { playerId, champId };
    return;
  }

  if (
    selected.value.playerId === playerId &&
    selected.value.champId === champId
  ) {
    selected.value = null;
    return;
  }
  pendingSwap.value = {
    a: { playerId: selected.value.playerId, champId: selected.value.champId },
    b: { playerId, champId },
  };
}

function confirmSwap() {
  if (!pendingSwap.value) return;
  const { a, b } = pendingSwap.value;

  const aPlayer = store.state.players.find((p) => p.id === a.playerId);
  const bPlayer = store.state.players.find((p) => p.id === b.playerId);
  if (!aPlayer || !bPlayer) {
    pendingSwap.value = null;
    selected.value = null;
    return;
  }

  const aIndex = aPlayer.picks.findIndex((c) => c.id === a.champId);
  const bIndex = bPlayer.picks.findIndex((c) => c.id === b.champId);
  if (aIndex === -1 || bIndex === -1) {
    pendingSwap.value = null;
    selected.value = null;
    return;
  }

  const tmp = aPlayer.picks[aIndex]!;
  aPlayer.picks.splice(aIndex, 1, bPlayer.picks[bIndex]!);
  bPlayer.picks.splice(bIndex, 1, tmp);

  pendingSwap.value = null;
  selected.value = null;
  swapMessage.value = "Intercambio realizado";
  clearMessageLater();
}

function cancelSwap() {
  pendingSwap.value = null;
  selected.value = null;
}

function goHome() {
  router.push({ path: "/" });
}

const winnerTitleRef = ref<HTMLElement | null>(null);
const revealContainerRef = ref<HTMLElement | null>(null);

// winnerChamps is provided by the page (FinalPage) as an array of champion objects
const safeWinnerChamps = computed(() => props.winnerChamps ?? []);

const currentIndex = ref(0);
const AUTO_ADVANCE_MS = 1500;
const RESUME_AFTER_MS = 4000;
let autoTimer: number | null = null;
let resumeTimer: number | null = null;

function startAutoAdvance() {
  stopAutoAdvance();
  const len = safeWinnerChamps.value.length;
  if (len <= 1) return;
  autoTimer = window.setInterval(() => {
    currentIndex.value =
      (currentIndex.value + 1) % safeWinnerChamps.value.length;
  }, AUTO_ADVANCE_MS) as unknown as number;
}

function stopAutoAdvance() {
  if (autoTimer !== null) {
    clearInterval(autoTimer);
    autoTimer = null;
  }
}

function scheduleResume() {
  if (resumeTimer !== null) {
    clearTimeout(resumeTimer);
  }
  resumeTimer = window.setTimeout(() => {
    startAutoAdvance();
    resumeTimer = null;
  }, RESUME_AFTER_MS) as unknown as number;
}

function userInteracted() {
  stopAutoAdvance();
  scheduleResume();
}

function nextChampion() {
  if (currentIndex.value < safeWinnerChamps.value.length - 1)
    currentIndex.value++;
  userInteracted();
}
function prevChampion() {
  if (currentIndex.value > 0) currentIndex.value--;
  userInteracted();
}

watch(
  () => props.winnerName,
  async (name) => {
    if (name) {
      currentIndex.value = 0;
      await nextTick();
      try {
        if (winnerTitleRef.value) {
          gsap.fromTo(
            winnerTitleRef.value,
            { scale: 0.8, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.6, ease: "back.out(1.7)" }
          );
        }
        if (revealContainerRef.value) {
          gsap.fromTo(
            revealContainerRef.value,
            { y: 30, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.6, ease: "power3.out" }
          );
        }
      } catch (e) {
        // ignore
      }
    }
  },
  { immediate: true }
);

watch(currentIndex, async () => {
  await nextTick();
  try {
    if (revealContainerRef.value) {
      gsap.fromTo(
        revealContainerRef.value,
        { scale: 0.96, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.45, ease: "power2.out" }
      );
    }
  } catch (e) {
    // ignore
  }
});

watch(safeWinnerChamps, () => {
  currentIndex.value = 0;
  startAutoAdvance();
});

onMounted(() => {
  if (props.winnerName) startAutoAdvance();
});

onUnmounted(() => {
  stopAutoAdvance();
  if (resumeTimer !== null) {
    clearTimeout(resumeTimer);
    resumeTimer = null;
  }
});

function setIndex(idx: number) {
  currentIndex.value = idx;
  userInteracted();
}
</script>

<template>
  <div class="final-overlay">
    <div class="final-panel">
      <h2>Resultados del draft</h2>
      <div class="final-instructions">
        <div v-if="pendingSwap">
          <div class="confirm-box">
            <div class="confirm-title">Confirmar intercambio</div>
            <div class="confirm-champs">
              <div class="confirm-item">
                <div class="player-label">{{ pendingAPlayerName }}</div>
                <div class="champ-large">
                  <ChampionCard
                    v-if="pendingAChampion"
                    :champion="pendingAChampion"
                  />
                  <div v-else class="champ-large empty">Sin campeón</div>
                </div>
              </div>

              <div class="confirm-vs">↔</div>

              <div class="confirm-item">
                <div class="player-label">{{ pendingBPlayerName }}</div>
                <div class="champ-large">
                  <ChampionCard
                    v-if="pendingBChampion"
                    :champion="pendingBChampion"
                  />
                  <div v-else class="champ-large empty">Sin campeón</div>
                </div>
              </div>
            </div>

            <div class="confirm-actions">
              <button class="confirm-btn" @click="confirmSwap">
                Confirmar intercambio
              </button>
              <button class="cancel-btn" @click="cancelSwap">Cancelar</button>
            </div>
          </div>
        </div>
        <div v-else>
          <div v-if="selected">
            Seleccionado: <strong>{{ selectedPlayerName }}</strong> — toca otro
            campeón para intercambiar
          </div>
          <div v-else>
            Toca una carta para seleccionar; luego toca otra para intercambiar.
          </div>
        </div>
        <div v-if="swapMessage" class="swap-msg">{{ swapMessage }}</div>
        <div class="final-actions">
          <button class="btn btn-primary" @click="goHome">Ir al inicio</button>
        </div>
      </div>
      <div class="grid">
        <div v-for="p in store.state.players" :key="p.id" class="player-block">
          <div class="player-header">{{ p.name }}</div>
          <div class="final-picks">
            <div
              v-for="c in p.picks"
              :key="c.id"
              class="final-chip"
              :class="{
                selected:
                  selected &&
                  selected.playerId === p.id &&
                  selected.champId === c.id,
              }"
              @click="onChampionClick(p.id, c.id)"
            >
              <div class="chip-inner">
                <ChampionCard :champion="resolvePickToChampion(c)" small />
                <span
                  v-if="
                    selected &&
                    selected.playerId === p.id &&
                    selected.champId === c.id
                  "
                  class="badge"
                  >1</span
                >
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.final-overlay {
  display: flex;
  justify-content: center;
  width: 100vw;
  min-height: 100vh;
  box-sizing: border-box;
  padding: 40px 48px;
  background: linear-gradient(180deg, #010a13 0%, #07121a 40%);
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}
.player-block {
  background-color: rgba(8, 12, 18, 0.98);
  padding: 10px;
  border-radius: 10px;
  min-height: 80px;
  display: flex;
  flex-direction: column;
}
.player-header {
  font-weight: 800;
  color: #ffd27f;
  margin-bottom: 8px;
}
.final-picks {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  overflow: auto;
}
.final-chip {
  cursor: pointer;
  border-radius: 8px;
  padding: 2px;
}
.final-chip.selected {
  outline: 2px solid var(--primary);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.5);
}
.chip-inner {
  position: relative;
  display: inline-block;
}
.badge {
  position: absolute;
  top: -6px;
  right: -6px;
  background: var(--primary);
  color: var(--dark);
  font-weight: 800;
  padding: 2px 6px;
  border-radius: 999px;
  font-size: 0.75rem;
}
.final-chip.selected {
  transform: scale(1.03);
  transition: transform 180ms ease, box-shadow 180ms ease;
}
.final-instructions {
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.swap-msg {
  background: rgba(0, 0, 0, 0.4);
  padding: 6px 10px;
  border-radius: 8px;
  color: var(--primary);
  font-weight: 700;
}
.confirm-box {
  width: 100%;
  background-color: rgba(12, 16, 22, 0.96);
  border-radius: 10px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: center;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);
}
.confirm-title {
  font-weight: 800;
  color: var(--secondary);
  font-size: 1.05rem;
}
.confirm-champs {
  display: flex;
  align-items: center;
  gap: 18px;
}
.confirm-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.player-label {
  color: var(--text-muted);
  font-weight: 700;
}
.champ-large {
  width: 120px;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.confirm-vs {
  font-size: 1.6rem;
  color: var(--primary);
}
.confirm-actions {
  display: flex;
  gap: 10px;
}
.confirm-btn {
  background: var(--primary);
  color: var(--dark);
  border: none;
  padding: 8px 14px;
  border-radius: 8px;
  font-weight: 800;
  cursor: pointer;
}
.cancel-btn {
  background: transparent;
  color: var(--text);
  border: 1px solid rgba(255, 255, 255, 0.06);
  padding: 8px 12px;
  border-radius: 8px;
  cursor: pointer;
}
.final-panel {
  width: 100%;
  max-width: 1100px;
  padding: 20px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.03);
  background-color: var(--dark-light);
  background-image: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  max-height: calc(100vh - 80px);
  overflow: auto;
}
.player-header {
  color: var(--secondary);
}

.winner-modal {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  background: linear-gradient(180deg, #081219, #07121a);
  border-radius: 10px;
  padding: 20px 26px;
  position: relative;
}
.winner-title {
  text-align: center;
  color: var(--secondary);
  font-size: 1.6rem;
  margin: 6px 0 8px 0;
}
.winner-sub {
  text-align: center;
  color: #9fb8ff;
  margin-bottom: 12px;
}
.winner-stats {
  display: flex;
  gap: 16px;
  justify-content: center;
  margin-bottom: 12px;
}
.stat-item {
  text-align: center;
}
.stat-value {
  font-weight: 900;
  font-size: 1.25rem;
  color: var(--primary-light);
}
.stat-label {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.match-breakdown {
  margin-top: 18px;
}
.matches-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 8px;
}
.matches-table th,
.matches-table td {
  padding: 8px 10px;
  text-align: left;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
}
.result-badge {
  padding: 6px 8px;
  border-radius: 8px;
  font-weight: 800;
}
.matches-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 12px;
}
.match-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 10px;
  padding: 12px;
  border: 1px solid rgba(255, 255, 255, 0.03);
}
.match-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.match-body {
  display: flex;
  align-items: center;
  gap: 18px;
}
.champ-col,
.opponent-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.champ,
.opponent .champ {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.champ-name {
  margin-top: 6px;
  color: var(--text-muted);
  font-weight: 700;
}
.versus {
  font-weight: 900;
  color: var(--primary);
}
.label {
  font-size: 0.85rem;
  color: var(--text-muted);
  font-weight: 800;
}
.result-badge.win {
  background: linear-gradient(90deg, #28a745, #1fa63b);
  color: #02120a;
}
.result-badge.loss {
  background: linear-gradient(90deg, #dc3545, #c5303a);
  color: #fff;
}
.reveal-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}
.reveal-holder {
  width: 480px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.reveal-counter {
  color: #9fb8ff;
  margin-top: 8px;
  font-weight: 700;
}
.nav-btn {
  background: transparent;
  border: none;
  color: var(--primary);
  font-size: 1.4rem;
  cursor: pointer;
}
.nav-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.thumbs {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  justify-content: center;
  flex-wrap: wrap;
}
.thumb {
  width: 72px;
  opacity: 0.7;
  cursor: pointer;
}
.thumb.active {
  outline: 2px solid var(--primary);
  opacity: 1;
}
.modal-close.small {
  position: absolute;
  right: 12px;
  top: 8px;
  background: transparent;
  border: none;
  color: #fff;
  font-size: 1.1rem;
  cursor: pointer;
}
</style>
