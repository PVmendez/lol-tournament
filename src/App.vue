<script setup lang="ts">
import { ref, computed, watch, onMounted } from "vue";
import { championUsageStore } from "./stores/championUsage";
import { useRoute } from "vue-router";
import { CheckOutlined } from "@ant-design/icons-vue";
import Bracket from "./components/Bracket.vue";
import GrandFinalPhase from "./components/GrandFinalPhase.vue";
import Statistics from "./components/Statistics.vue";
import type { Player, Match, TournamentState, Champion } from "./types/index";
import { TournamentUtils } from "./utils/tournament";
import { storageUtils } from "./utils/storage";
import { fetchAllChampions } from "./utils/championService";
import { CHAMPIONS, DEFAULT_THEMES } from "./data/champions";

const players = ref<Player[]>([]);
const matches = ref<Match[]>([]);
const themes = ref(DEFAULT_THEMES);
const currentRound = ref(1);
const phase = ref<number>(1);

const allChampions = ref<Champion[]>([]);
const loadingChampions = ref(true);
const championsError = ref<string | null>(null);

const showSetupModal = ref(true);
const showThemeManager = ref(false);
// control panel desplegable (empieza cerrado)
const showControlPanel = ref(false);
// switch between bracket and grand final view
const showGrandFinalView = ref(false);
// flags to control when champion selection is allowed
const matchesAssigned = ref(false);
const themesAssigned = ref(false);
const newThemeName = ref("");
const newThemeDesc = ref("");
const editedPlayerNames = ref<string[]>([]);

onMounted(async () => {
  try {
    loadingChampions.value = true;
    championsError.value = null;

    const data = await fetchAllChampions();
    allChampions.value = data;
    console.log(`${data.length} campeones cargados desde Data Dragon`);
  } catch (error) {
    console.error("Error cargando de Data Dragon, usando fallback:", error);
    championsError.value =
      error instanceof Error ? error.message : "Error desconocido";
    allChampions.value = CHAMPIONS;
  } finally {
    loadingChampions.value = false;
  }

  const saved = storageUtils.loadTournament();
  if (saved) {
    players.value = saved.players;
    matches.value = saved.matches;
    themes.value = saved.themes;
    currentRound.value = saved.currentRound;
    phase.value = (saved as any).phase || 1;
    showSetupModal.value = false;
  }

  // Si no hay estado guardado y el modal de setup está activo, prefill los nombres
  if (!saved && showSetupModal.value && editedPlayerNames.value.length === 0) {
    const defaults = TournamentUtils.createInitialPlayers();
    editedPlayerNames.value = defaults.map((p) => p.name);
  }
});

const playersMap = computed(() => {
  const map = new Map<string, string>();
  players.value.forEach((p) => map.set(p.id, p.name));
  return map;
});

const themesMap = computed(() => {
  const map = new Map<string, string>();
  themes.value.forEach((t) => map.set(t.id, t.name));
  return map;
});

const route = useRoute();
const isHomeRoute = computed(() => route.path === "/");

const grandFinalMatch = computed(() => {
  return matches.value.find((m) => m.id === "match-grand-final");
});

const initTournament = () => {
  const newPlayers = TournamentUtils.createInitialPlayers();
  // if there are no edited names (first time), prefill them
  if (editedPlayerNames.value.length === 0) {
    editedPlayerNames.value = newPlayers.map((p) => p.name);
  }

  // apply edited names (if any) when creating the players used by the tournament
  players.value = newPlayers.map((p, i) => ({
    ...p,
    name: editedPlayerNames.value[i] || p.name,
  }));

  matches.value = TournamentUtils.createInitialMatches(players.value);
  // fresh init: matches and themes are not yet assigned
  matchesAssigned.value = false;
  themesAssigned.value = false;
  currentRound.value = 1;
  phase.value = 1;
  saveTournamentState();
  showSetupModal.value = false;
};

const shuffleInitialMatches = () => {
  matches.value = TournamentUtils.assignPlayersToInitialMatches(
    matches.value,
    players.value
  );
  // mark that matches have been assigned
  matchesAssigned.value = true;
  saveTournamentState();
  const grandFinal = matches.value.find((m) => m.id === "match-grand-final");
  if (grandFinal && grandFinal.player1 && grandFinal.player2) {
    phase.value = 2;
    saveTournamentState();
  }
};

const assignRandomThemes = () => {
  matches.value = TournamentUtils.assignThemesToMatches(
    matches.value,
    themes.value,
    { force: true }
  );
  // mark that themes have been assigned
  themesAssigned.value = true;
  saveTournamentState();
};

const handleSetWinner = (matchId: string, winnerId: string) => {
  const matchIndex = matches.value.findIndex((m) => m.id === matchId);
  if (matchIndex === -1) return;

  const match = matches.value[matchIndex];
  if (!match) return;

  const loserPlayerId =
    match.player1 === winnerId ? match.player2 : match.player1;

  match.winner = winnerId;
  match.status = "completed";

  const winnerIdx = players.value.findIndex((p) => p.id === winnerId);
  const loserIdx = players.value.findIndex((p) => p.id === loserPlayerId);

  if (winnerIdx !== -1 && players.value[winnerIdx]) {
    players.value[winnerIdx]!.wins++;
  }
  if (loserIdx !== -1 && players.value[loserIdx]) {
    players.value[loserIdx]!.losses++;
  }

  if (match.bracket === "winner") {
    if (match.nextMatchId) {
      movePlayerToNextMatch(winnerId, match.nextMatchId);
    } else if (match.round === 3 && match.id === "match-wb-final") {
      movePlayerToNextMatch(winnerId, "match-grand-final");
    }
  }

  if (
    match.bracket === "winner" &&
    match.id === "match-wb-final" &&
    loserPlayerId
  ) {
    movePlayerToNextMatch(loserPlayerId, "match-grand-final-qualifier");
  } else if (match.bracket === "winner" && loserPlayerId) {
    moveLoserToLoserBracket(loserPlayerId, match.round, match.id);
  }

  if (match.bracket === "loser" && match.nextMatchId) {
    movePlayerToNextMatch(winnerId, match.nextMatchId);
  }

  if (matchId === "match-grand-final-qualifier" && match.winner) {
    movePlayerToNextMatch(match.winner, "match-grand-final");
  }

  if (matchId === "match-grand-final" && match.player1 && match.player2) {
    const bo3Games = ["match-grand-final-bo3-2", "match-grand-final-bo3-3"];
    for (const bo3Id of bo3Games) {
      const bo3Match = matches.value.find((m) => m.id === bo3Id);
      if (bo3Match) {
        bo3Match.player1 = match.player1;
        bo3Match.player2 = match.player2;
      }
    }
  }

  saveTournamentState();
};

const movePlayerToNextMatch = (playerId: string, nextMatchId: string) => {
  const nextMatch = matches.value.find((m) => m.id === nextMatchId);
  if (!nextMatch) return;

  if (!nextMatch.player1) {
    nextMatch.player1 = playerId;
  } else if (!nextMatch.player2) {
    nextMatch.player2 = playerId;
  }
};

const moveLoserToLoserBracket = (
  playerId: string,
  round: number,
  fromMatchId?: string
) => {
  if (round === 1) {
    if (fromMatchId && fromMatchId.startsWith("match-wb-1-")) {
      const parts = fromMatchId.split("-");
      const wbIdx = Number(parts[parts.length - 1]);
      const targetMatchIndex = Math.floor(wbIdx / 2); // 0 or 1
      const targetMatch = matches.value.find(
        (m) => m.id === `match-lb-1-${targetMatchIndex}`
      );
      if (targetMatch) {
        if (wbIdx % 2 === 0) {
          if (!targetMatch.player1) {
            targetMatch.player1 = playerId;
            return;
          }
        } else {
          if (!targetMatch.player2) {
            targetMatch.player2 = playerId;
            return;
          }
        }
        if (!targetMatch.player1) {
          targetMatch.player1 = playerId;
          return;
        } else if (!targetMatch.player2) {
          targetMatch.player2 = playerId;
          return;
        }
      }
    }

    const lbMatches = matches.value.filter(
      (m) => m.bracket === "loser" && m.round === 1
    );
    for (const match of lbMatches) {
      if (!match.player1) {
        match.player1 = playerId;
        return;
      } else if (!match.player2) {
        match.player2 = playerId;
        return;
      }
    }
  } else if (round === 2) {
    if (fromMatchId && fromMatchId.startsWith("match-wb-2-")) {
      const parts = fromMatchId.split("-");
      const wbIdx = Number(parts[parts.length - 1]);
      const targetMatch = matches.value.find(
        (m) => m.id === `match-lb-2-${wbIdx}`
      );
      if (targetMatch) {
        if (!targetMatch.player2) {
          targetMatch.player2 = playerId;
          return;
        } else if (!targetMatch.player1) {
          targetMatch.player1 = playerId;
          return;
        }
      }
    }

    const lbMatches = matches.value.filter(
      (m) => m.bracket === "loser" && m.round === 2
    );
    for (const match of lbMatches) {
      if (!match.player1) {
        match.player1 = playerId;
        return;
      } else if (!match.player2) {
        match.player2 = playerId;
        return;
      }
    }
  }
};

const handleUpdateChampions = (
  matchId: string,
  champion1: string | null,
  champion2: string | null
) => {
  const match = matches.value.find((m) => m.id === matchId);
  if (!match) return;

  if (match.player1 && champion1) {
    match.champion1 = champion1;
    const player = players.value.find((p) => p.id === match.player1);
    if (player && !player.championUsed.includes(champion1)) {
      player.championUsed.push(champion1);
    }
    championUsageStore.markUsed(champion1);
  }

  if (match.player2 && champion2) {
    match.champion2 = champion2;
    const player = players.value.find((p) => p.id === match.player2);
    if (player && !player.championUsed.includes(champion2)) {
      player.championUsed.push(champion2);
    }
    championUsageStore.markUsed(champion2);
  }

  match.status = "in-progress";
  saveTournamentState();
};

const addCustomTheme = () => {
  if (newThemeName.value.trim()) {
    themes.value.push({
      id: `custom-${Date.now()}`,
      name: newThemeName.value,
      description: newThemeDesc.value,
    });
    newThemeName.value = "";
    newThemeDesc.value = "";
    saveTournamentState();
  }
};

const saveTournamentState = () => {
  const state: TournamentState = {
    players: players.value,
    matches: matches.value,
    themes: themes.value,
    currentRound: currentRound.value,
    finished: false,
    phase: phase.value,
    startTime: Date.now(),
  };
  storageUtils.saveTournament(state);
};

const loadTournamentState = () => {
  const state = storageUtils.loadTournament();
  if (state) {
    players.value = state.players;
    matches.value = state.matches;
    themes.value = state.themes;
    currentRound.value = state.currentRound;
    editedPlayerNames.value = players.value.map((p) => p.name);
    phase.value = (state as any).phase || 1;
    showSetupModal.value = false;
    // infer whether matches and themes were already assigned in saved state
    matchesAssigned.value = matches.value.some((m) => m.player1 && m.player2);
    themesAssigned.value = matches.value.some((m) => !!m.theme);
  }
};

const resetTournament = () => {
  if (
    confirm(
      "¿Estás seguro de que deseas reiniciar el torneo? Se perderán todos los datos."
    )
  ) {
    storageUtils.clearTournament();
    players.value = [];
    matches.value = [];
    themes.value = DEFAULT_THEMES;
    currentRound.value = 1;
    phase.value = 1;
    showSetupModal.value = true;
    matchesAssigned.value = false;
    themesAssigned.value = false;
  }
};

// abrir modal de configuración para editar jugadores sin reiniciar
const openSetup = () => {
  if (players.value.length > 0) {
    editedPlayerNames.value = players.value.map((p) => p.name);
  } else {
    editedPlayerNames.value = TournamentUtils.createInitialPlayers().map(
      (p) => p.name
    );
  }
  // close the control drawer when opening the modal
  showControlPanel.value = false;
  showSetupModal.value = true;
};

const exportBracket = () => {
  const html = TournamentUtils.exportBracketAsHTML(
    players.value,
    matches.value,
    themes.value
  );
  const blob = new Blob([html], { type: "text/html" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `bracket-${Date.now()}.html`;
  a.click();
  window.URL.revokeObjectURL(url);
};

watch([players, matches, themes, currentRound], () => {
  if (players.value.length > 0) {
    saveTournamentState();
  }
});

watch(
  () => matches.value,
  (m) => {
    championUsageStore.syncFromMatches(m);
  },
  { deep: true }
);

watch(
  () =>
    matches.value.map((m) => ({
      id: m.id,
      player1: m.player1,
      player2: m.player2,
    })),
  () => {
    const grandFinal = matches.value.find((m) => m.id === "match-grand-final");
    if (grandFinal && grandFinal.player1 && grandFinal.player2) {
      if (phase.value !== 2) {
        phase.value = 2;
        saveTournamentState();
      }
    }
  },
  { deep: true }
);

// when tournament reaches phase 2 (grand final), show the grand final view by default
watch(
  () => phase.value,
  (val) => {
    if (val === 2) showGrandFinalView.value = true;
  }
);

onMounted(() => {
  loadTournamentState();
  if (players.value.length === 0) {
    showSetupModal.value = true;
  }
  championUsageStore.syncFromMatches(matches.value);
});
</script>

<template>
  <div class="app-container">
    <header class="app-header">
      <div class="header-content">
        <h1>
          <i class="fa-solid fa-gamepad"></i> LoL Tournament 1v1 - Doble
          Eliminación
        </h1>
        <div class="header-actions">
          <button
            class="btn btn-danger"
            @click="resetTournament"
            title="Reiniciar torneo"
          >
            <i class="fa-solid fa-rotate-right"></i>
            <span class="visually-hidden">Reiniciar</span>
          </button>

          <button
            class="btn btn-export"
            @click="exportBracket"
            title="Exportar como HTML"
          >
            <i class="fa-solid fa-file-export"></i>
            <span class="visually-hidden">Exportar</span>
          </button>

          <router-link
            to="/champions"
            class="btn btn-theme"
            title="Ver campeones"
          >
            <i class="fa-solid fa-gamepad"></i>
            <span class="visually-hidden">Campeones</span>
          </router-link>

          <router-link
            to="/stats"
            class="btn btn-theme"
            title="Ver estadísticas"
          >
            <i class="fa-solid fa-chart-bar"></i>
            <span class="visually-hidden">Estadísticas</span>
          </router-link>

          <router-link to="/" class="btn btn-theme" title="Ir al inicio">
            <i class="fa-solid fa-house"></i>
            <span class="visually-hidden">Inicio</span>
          </router-link>

          <button
            class="btn btn-theme"
            @click="showThemeManager = !showThemeManager"
            title="Gestionar temas"
          >
            <i class="fa-solid fa-palette"></i>
            <span class="visually-hidden">Temas</span>
          </button>
        </div>
      </div>
    </header>

    <template v-if="isHomeRoute">
      <div
        v-if="showSetupModal"
        class="modal-overlay"
        @click.self="initTournament"
      >
        <div class="modal-dialog">
          <h2>Configurar Torneo</h2>

          <div class="setup-section">
            <h3>Nombres de los Jugadores</h3>
            <div class="player-inputs">
              <div
                v-for="(_, i) in editedPlayerNames"
                :key="`player-${i}`"
                class="player-input-group"
              >
                <label>Jugador {{ i + 1 }}</label>
                <input
                  v-model="editedPlayerNames[i]"
                  type="text"
                  class="input-field"
                  placeholder="Nombre del jugador"
                />
              </div>
            </div>
          </div>

          <div class="setup-actions">
            <button class="btn btn-primary" @click="initTournament">
              <CheckOutlined />
              <span>Comenzar Torneo</span>
            </button>
          </div>
        </div>
      </div>

      <div
        v-if="showThemeManager"
        class="modal-overlay"
        @click.self="showThemeManager = false"
      >
        <div class="modal-dialog">
          <h2>Gestionar Temas</h2>

          <div class="setup-section">
            <h3>Temas Actuales</h3>
            <div class="themes-list">
              <div v-for="theme in themes" :key="theme.id" class="theme-item">
                <div>
                  <strong>{{ theme.name }}</strong>
                  <p>{{ theme.description }}</p>
                </div>
              </div>
            </div>
          </div>

          <div class="setup-section">
            <h3>Agregar Nuevo Tema</h3>
            <div class="add-theme-form">
              <input
                v-model="newThemeName"
                type="text"
                class="input-field"
                placeholder="Nombre del tema"
              />
              <input
                v-model="newThemeDesc"
                type="text"
                class="input-field"
                placeholder="Descripción"
              />
              <button class="btn btn-primary" @click="addCustomTheme">
                Agregar Tema
              </button>
            </div>
          </div>

          <div class="setup-actions">
            <button class="btn btn-primary" @click="showThemeManager = false">
              Cerrar
            </button>
          </div>
        </div>
      </div>

      <main class="main-content" v-if="!showSetupModal && isHomeRoute">
        <div v-show="showControlPanel" class="control-panel control-drawer">
          <div
            class="control-header"
            @click="showControlPanel = !showControlPanel"
          >
            <h2>
              <i class="fa-solid fa-gear" aria-hidden="true"></i> Panel de
              Control
            </h2>
            <div class="control-actions">
              <button
                class="btn btn-secondary"
                @click.stop="openSetup"
                title="Reconfigurar jugadores"
              >
                <i class="fa-solid fa-user-edit"></i>
              </button>

              <button
                class="btn btn-secondary"
                @click.stop="showGrandFinalView = !showGrandFinalView"
                :title="showGrandFinalView ? 'Ver Bracket' : 'Ver Gran Final'"
              >
                <i class="fa-solid fa-trophy"></i>
              </button>

              <button
                class="btn btn-secondary control-toggle"
                @click.stop="showControlPanel = !showControlPanel"
                :title="showControlPanel ? 'Ocultar panel' : 'Mostrar panel'"
              >
                <i
                  :class="
                    showControlPanel
                      ? 'fa-solid fa-chevron-up'
                      : 'fa-solid fa-chevron-down'
                  "
                ></i>
              </button>
            </div>
          </div>

          <transition name="slide-fade">
            <div v-show="showControlPanel" class="control-body">
              <div class="control-buttons">
                <button
                  class="btn btn-action"
                  @click="shuffleInitialMatches"
                  title="Sortear enfrentamientos"
                >
                  <i class="fa-solid fa-dice" aria-hidden="true"></i>
                  <span>Sortear Enfrentamientos</span>
                </button>
                <button
                  class="btn btn-action"
                  @click="assignRandomThemes"
                  title="Asignar temas aleatorios"
                >
                  <i class="fa-solid fa-theater-masks" aria-hidden="true"></i>
                  <span>Sortear Temas</span>
                </button>
                <button
                  class="btn btn-action"
                  @click="showGrandFinalView = !showGrandFinalView"
                  :title="
                    showGrandFinalView ? 'Volver al Bracket' : 'Ver Gran Final'
                  "
                >
                  <i class="fa-solid fa-trophy" aria-hidden="true"></i>
                  <span>{{
                    showGrandFinalView ? "Ver Bracket" : "Ver Gran Final"
                  }}</span>
                </button>
                <button
                  class="btn btn-secondary"
                  @click="showThemeManager = !showThemeManager"
                  title="Gestionar temas"
                >
                  <i class="fa-solid fa-edit" aria-hidden="true"></i>
                  <span>Personalizar Temas</span>
                </button>
              </div>
            </div>
          </transition>
        </div>

        <!-- botón flotante: solo el icono del engranaje cuando el panel está cerrado -->
        <button
          v-if="!showControlPanel && isHomeRoute && !showSetupModal"
          class="floating-gear"
          @click="showControlPanel = !showControlPanel"
          title="Abrir panel de control"
        >
          <i class="fa-solid fa-gear"></i>
        </button>

        <!-- botón flotante adicional para alternar entre Bracket y Gran Final -->
        <button
          v-if="!showControlPanel && isHomeRoute && !showSetupModal"
          class="floating-trophy"
          @click="showGrandFinalView = !showGrandFinalView"
          :title="showGrandFinalView ? 'Ver Bracket' : 'Ver Gran Final'"
        >
          <i class="fa-solid fa-trophy"></i>
        </button>
        <div class="main-grid" v-if="!showGrandFinalView">
          <div class="bracket-section">
            <Bracket
              :matches="matches"
              :players="playersMap"
              :themes="themesMap"
              :champions="allChampions"
              :selection-enabled="matchesAssigned && themesAssigned"
              :phase="showGrandFinalView ? phase : 1"
              @set-winner="handleSetWinner"
              @update-champions="handleUpdateChampions"
            />
          </div>

          <div class="sidebars">
            <div class="sidebar-item">
              <div class="champions-link-card">
                <router-link to="/champions" class="btn btn-theme">
                  <i class="fa-solid fa-gamepad" aria-hidden="true"></i>
                  <span>Ver Selector de Campeones</span>
                </router-link>
                <div
                  class="small-note"
                  style="
                    margin-top: 8px;
                    color: var(--text-muted);
                    font-size: 0.9em;
                  "
                >
                  Campeones: {{ allChampions.length }}
                </div>
              </div>
            </div>

            <div class="sidebar-item">
              <Statistics
                :players="players"
                :matches="matches"
                :currentRound="currentRound"
                :champions="allChampions"
              />
            </div>
          </div>
        </div>

        <div
          v-if="showGrandFinalView && grandFinalMatch"
          class="grand-final-container"
        >
          <GrandFinalPhase
            :match="grandFinalMatch"
            :players="playersMap"
            :themes="themesMap"
            :champions="allChampions"
            :selection-enabled="matchesAssigned && themesAssigned"
            :players-data="players"
            :all-matches="matches"
            @set-winner="handleSetWinner"
            @update-champions="handleUpdateChampions"
          />
        </div>
      </main>
    </template>

    <template v-else>
      <router-view
        :matches="matches"
        :players="players"
        :currentRound="currentRound"
        :champions="allChampions"
      />
    </template>
  </div>
</template>

<style scoped>
:root {
  --primary: #0a8fff;
  --primary-light: #0fb9ff;
  --secondary: #ffa500;
  --success: #28a745;
  --danger: #dc3545;
  --dark: #010a13;
  --dark-light: #0a1428;
  --text: #f0f0f0;
  --text-muted: #888;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.app-container {
  background: linear-gradient(135deg, var(--dark) 0%, #0f2438 100%);
  color: var(--text);
  min-height: 100vh;
  font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
}

.app-header {
  background: linear-gradient(90deg, #010a13 0%, #0a1a2e 100%);
  border-bottom: 3px solid var(--primary);
  padding: 20px;
  box-shadow: 0 4px 20px rgba(10, 143, 255, 0.2);
  position: sticky;
  top: 0;
  z-index: 50;
}

.header-content {
  max-width: 1400px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.app-header h1 {
  color: var(--primary);
  font-size: 1.8em;
  flex: 1;
  min-width: 300px;
}

.header-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.btn {
  padding: 10px 16px;
  border: 2px solid var(--primary);
  background: var(--dark-light);
  color: var(--primary);
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.3s ease;
  font-size: 0.9em;
}

.btn:hover {
  background: var(--primary);
  color: var(--dark);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(10, 143, 255, 0.3);
}

.btn-danger {
  border-color: var(--danger);
  color: var(--danger);
}

.btn-danger:hover {
  background: var(--danger);
  color: white;
}

.btn-export {
  border-color: var(--success);
  color: var(--success);
}

.btn-export:hover {
  background: var(--success);
  color: white;
}

.btn-theme {
  border-color: var(--secondary);
  color: var(--secondary);
}

.btn-theme:hover {
  background: var(--secondary);
  color: var(--dark);
}

.btn-primary {
  border-color: var(--primary);
  color: var(--primary);
}

.btn-primary:hover {
  background: var(--primary);
  color: var(--dark);
}

.btn-secondary {
  border-color: var(--text-muted);
  color: var(--text-muted);
}

.btn-secondary:hover {
  border-color: var(--text);
  color: var(--text);
}

.btn-action {
  border-color: var(--primary);
  color: var(--primary);
  flex: 1;
  min-width: 150px;
}

.btn-action:hover {
  background: var(--primary);
  color: var(--dark);
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  padding: 20px;
}

.modal-dialog {
  background: linear-gradient(135deg, #0a1428 0%, #0f2438 100%);
  border: 2px solid var(--primary);
  border-radius: 8px;
  padding: 30px;
  max-width: 600px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 8px 32px rgba(10, 143, 255, 0.3);
}

.modal-dialog h2 {
  color: var(--primary);
  margin-bottom: 20px;
  font-size: 1.5em;
}

.modal-dialog h3 {
  color: var(--primary-light);
  margin-bottom: 15px;
  margin-top: 20px;
  font-size: 1.1em;
}

.setup-section {
  margin-bottom: 25px;
}

.player-inputs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 15px;
  margin-bottom: 20px;
}

.player-input-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.player-input-group label {
  color: var(--text-muted);
  font-weight: bold;
  font-size: 0.85em;
}

.input-field {
  padding: 10px;
  background: #0f2438;
  border: 1px solid var(--primary);
  border-radius: 4px;
  color: var(--text);
  font-size: 0.95em;
  transition: all 0.3s ease;
}

.input-field:focus {
  outline: none;
  border-color: var(--primary-light);
  box-shadow: 0 0 8px rgba(10, 185, 255, 0.5);
}

.themes-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 300px;
  overflow-y: auto;
}

.theme-item {
  background: #0f2438;
  border-left: 3px solid var(--secondary);
  padding: 12px;
  border-radius: 4px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.theme-item strong {
  color: var(--secondary);
  display: block;
  margin-bottom: 4px;
}

.theme-item p {
  color: var(--text-muted);
  font-size: 0.85em;
  margin: 0;
}

.add-theme-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.setup-actions {
  display: flex;
  gap: 10px;
  margin-top: 25px;
}

.setup-actions button {
  flex: 1;
}

.main-content {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px;
}

.control-panel {
  background: linear-gradient(135deg, #0a1428 0%, #0f2438 100%);
  border: 2px solid var(--primary);
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 25px;
  box-shadow: 0 4px 15px rgba(10, 143, 255, 0.2);
}

.control-panel h2 {
  color: var(--primary);
  margin-bottom: 15px;
  font-size: 1.2em;
}

.control-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  cursor: pointer;
}

.control-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.control-toggle {
  padding: 8px 10px;
  border-radius: 6px;
}

.control-body {
  margin-top: 12px;
}

/* transición suave para desplegar */
.slide-fade-enter-active,
.slide-fade-leave-active {
  transition: all 220ms ease;
}
.slide-fade-enter-from,
.slide-fade-leave-to {
  max-height: 0;
  opacity: 0;
  transform: translateY(-6px);
}
.slide-fade-enter-to,
.slide-fade-leave-from {
  max-height: 400px;
  opacity: 1;
  transform: translateY(0);
}

/* botón flotante con sólo el icono */
.floating-gear {
  position: fixed;
  right: 20px;
  bottom: 20px;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: var(--primary);
  color: var(--dark);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 20px rgba(10, 143, 255, 0.3);
  border: none;
  cursor: pointer;
  z-index: 60;
  font-size: 18px;
}

.floating-gear:hover {
  transform: translateY(-3px);
}

/* botón flotante para alternar a la Gran Final / Bracket */
.floating-trophy {
  position: fixed;
  right: 86px; /* sit a bit left of the gear */
  bottom: 20px;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: var(--secondary);
  color: var(--dark);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 20px rgba(255, 165, 0, 0.15);
  border: none;
  cursor: pointer;
  z-index: 60;
  font-size: 18px;
}

.floating-trophy:hover {
  transform: translateY(-3px);
}

/* estilo del drawer que se despliega desde la esquina inferior derecha */
.control-drawer {
  position: fixed;
  right: 20px;
  bottom: 90px;
  width: 360px;
  max-height: 72vh;
  overflow: auto;
  border-radius: 10px;
  transform-origin: bottom right;
  z-index: 70;
}

/* animación específica para drawer (aparece/desaparece desde abajo) */
.slide-fade-enter-from,
.slide-fade-leave-to {
  transform: translateY(12px) scale(0.98);
  opacity: 0;
}
.slide-fade-enter-to,
.slide-fade-leave-from {
  transform: translateY(0) scale(1);
  opacity: 1;
}

.control-buttons {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.control-buttons button {
  flex: 1;
  min-width: 150px;
}

.main-grid {
  display: grid;
  grid-template-columns: 1fr 350px;
  gap: 20px;
  margin-bottom: 40px;
}

.bracket-section {
  display: flex;
  flex-direction: column;
}

.sidebars {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.sidebar-item {
  height: fit-content;
}

.loading-info,
.error-info {
  padding: 15px;
  border-radius: 6px;
  margin-bottom: 15px;
  font-weight: bold;
  text-align: center;
}

.loading-info {
  background: #0f3a5c;
  color: #0fb9ff;
  border: 2px solid #0a8fff;
}

.error-info {
  background: #3a2215;
  color: #ffa500;
  border: 2px solid #ffa500;
}

@media (max-width: 1024px) {
  .main-grid {
    grid-template-columns: 1fr;
  }

  .sidebars {
    flex-direction: row;
  }

  .sidebar-item {
    flex: 1;
  }

  .app-header h1 {
    font-size: 1.4em;
  }

  .header-content {
    flex-direction: column;
  }

  .header-actions {
    width: 100%;
    justify-content: flex-start;
  }
}

@media (max-width: 768px) {
  .app-header {
    padding: 15px;
  }

  .app-header h1 {
    font-size: 1.2em;
  }

  .header-actions {
    gap: 5px;
  }

  .btn {
    padding: 8px 12px;
    font-size: 0.8em;
  }

  .main-content {
    padding: 10px;
  }

  .control-buttons {
    flex-direction: column;
  }

  .control-buttons button {
    width: 100%;
  }

  .sidebars {
    flex-direction: column;
  }

  .modal-dialog {
    padding: 20px;
    max-width: 90vw;
  }

  .player-inputs {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .app-header h1 {
    font-size: 1em;
  }

  .btn {
    padding: 6px 10px;
    font-size: 0.75em;
  }
}
</style>
