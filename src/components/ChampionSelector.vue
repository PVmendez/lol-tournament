<template>
  <div class="champions-selector" :class="{ compact: props.compact }">
    <div class="selector-header">
      <h3><i class="fa-solid fa-gamepad"></i> Selector de Campeones</h3>
      <div class="info-text">
        Campeones disponibles: <strong>{{ availableCount }}</strong> /
        {{ totalCount }}
      </div>
      <div class="counts" aria-hidden="true">
        Mostrando: <strong>{{ filteredChampions.length }}</strong> /
        {{ totalCount }}
      </div>
    </div>

    <div v-if="loading" class="loading-message">
      <i class="fa-solid fa-hourglass-half" aria-hidden="true"></i>
      <span> Cargando campeones desde Data Dragon...</span>
    </div>

    <div v-else-if="error" class="error-message">
      <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
      <span> Error cargando campeones: {{ error }}</span>
    </div>

    <div v-else>
      <div class="selector-controls">
        <input
          type="search"
          v-model="searchQuery"
          placeholder="Buscar por nombre..."
          class="search-input"
          aria-label="Buscar campeones por nombre"
        />

        <select
          v-if="!props.lockFilters"
          v-model="selectedRole"
          class="role-select"
          aria-label="Filtrar por rol"
        >
          <option value="">Todos los roles</option>
          <option v-for="role in roles" :key="role" :value="role">
            {{ role }}
          </option>
        </select>
      </div>

      <div v-if="filteredChampions.length === 0" class="no-results">
        <div class="no-results-text">
          <i class="fa-solid fa-circle-exclamation"></i>
          <span>
            No hay campeones que coincidan con el tema seleccionado. Comprueba
            el tema o cambia a 'Libre'.
          </span>
        </div>
      </div>

      <div class="champions-grid">
        <div
          v-for="champion in filteredChampions"
          :key="champion.id"
          class="champion-item"
          :class="{ disabled: isChampionUsed(champion.id) }"
          @click="selectChampion(champion)"
          :title="`${champion.name} - ${champion.tags.join(', ')}`"
        >
          <div class="champion-image-container">
            <img
              :src="champion.imageUrl"
              :alt="champion.name"
              class="champion-image"
              @error="onImageError"
            />
          </div>

          <div class="champion-info">
            <div class="champion-name">{{ champion.name }}</div>
            <div class="champion-tags">
              <span
                v-for="tag in champion.tags.slice(0, 2)"
                :key="tag"
                class="tag"
              >
                {{ tag }}
              </span>
            </div>
          </div>

          <div v-if="isChampionUsed(champion.id)" class="used-badge">
            <i class="fa-solid fa-check" aria-hidden="true"></i> Usado
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { fetchAllChampions } from "../utils/championService";
import { DEFAULT_THEMES } from "../data/champions";
import type { Champion } from "../types/index";

const loading = ref(true);
const error = ref<string | null>(null);
const loadedChampions = ref<Champion[]>([]);

interface Props {
  champions: Champion[];
  usedChampions: string[];
  compact?: boolean;
  themeFilter?: string | null;
  lockFilters?: boolean;
  disabledChampions?: string[];
  hideDisabled?: boolean;
}

interface Emits {
  "select-champion": [champion: Champion];
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

onMounted(async () => {
  try {
    loading.value = true;
    error.value = null;

    if (props.champions.length === 0) {
      const data = await fetchAllChampions();
      loadedChampions.value = data;
    } else {
      loadedChampions.value = props.champions;
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : "Error desconocido";
    console.error("Error cargando campeones:", err);
  } finally {
    loading.value = false;
  }
});

const champions = computed(() => {
  return loadedChampions.value.length > 0
    ? loadedChampions.value
    : props.champions;
});

const disabledSet = computed(() => {
  const s = new Set<string>(props.usedChampions || []);
  if (props.disabledChampions) {
    props.disabledChampions.forEach((d) => s.add(d));
  }
  return s;
});

const availableCount = computed(() => {
  const count = champions.value.length - disabledSet.value.size;
  return count < 0 ? 0 : count;
});

const totalCount = computed(() => {
  return champions.value.length;
});

const searchQuery = ref("");
const selectedRole = ref<string | null>("");

const roles = computed(() => {
  const set = new Set<string>();
  champions.value.forEach((c: Champion) =>
    c.tags.forEach((t: string) => set.add(t))
  );
  return Array.from(set).sort();
});

const filteredChampions = computed(() => {
  const q = (searchQuery.value || "").trim().toLowerCase();
  return champions.value.filter((c: Champion) => {
    if (props.hideDisabled !== false && disabledSet.value.has(c.id))
      return false;

    if (props.themeFilter && props.themeFilter !== "theme-libre") {
      const allowed = themeIdToTags(props.themeFilter);
      if (!allowed.some((tag) => c.tags.includes(tag))) return false;
    }

    if (
      selectedRole.value &&
      selectedRole.value !== "" &&
      !c.tags.includes(selectedRole.value)
    )
      return false;
    if (q && !c.name.toLowerCase().includes(q)) return false;
    return true;
  });
});

const themeIdToTags = (themeIdOrName: string): string[] => {
  if (!themeIdOrName) return [];
  const needle = themeIdOrName.toString().toLowerCase();

  const found = DEFAULT_THEMES.find(
    (t) => t.id.toLowerCase() === needle || t.name.toLowerCase() === needle
  );

  const id = found ? found.id : themeIdOrName;

  switch (id) {
    case "theme-duelistas":
      return ["Fighter"];
    case "theme-magos":
      return ["Mage"];
    case "theme-adcs":
      return ["ADC"];
    case "theme-asesinos":
      return ["Assassin"];
    case "theme-tanques":
      return ["Tank"];
    case "theme-libre":
      return [];
    default:
      const kw = id.toLowerCase();
      if (kw.includes("mago") || kw.includes("mage")) return ["Mage"];
      if (kw.includes("adc")) return ["ADC"];
      if (kw.includes("duel") || kw.includes("duelista")) return ["Fighter"];
      if (kw.includes("asesin") || kw.includes("assassin")) return ["Assassin"];
      if (kw.includes("tanque") || kw.includes("tank")) return ["Tank"];
      console.warn("ChampionSelector: unknown theme filter:", themeIdOrName);
      return [];
  }
};

const isChampionUsed = (championId: string): boolean => {
  return disabledSet.value.has(championId);
};

const selectChampion = (champion: Champion) => {
  if (!isChampionUsed(champion.id)) {
    emit("select-champion", champion);
  }
};

const onImageError = (event: Event) => {
  const img = event.target as HTMLImageElement;
  img.style.display = "none";
};
</script>

<style scoped>
.champions-selector {
  background: linear-gradient(135deg, #0a1428 0%, #0f2438 100%);
  border: 2px solid #0a8fff;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 4px 15px rgba(10, 143, 255, 0.2);
}

.selector-header {
  margin-bottom: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
}

.selector-header h3 {
  color: #0a8fff;
  margin: 0;
  font-size: 1.2em;
}

.selector-controls {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 12px;
}

.search-wrap {
  display: flex;
  align-items: center;
  background: #071826;
  border: 1px solid rgba(10, 143, 255, 0.15);
  padding: 6px 8px;
  border-radius: 6px;
  flex: 1 1 40%;
  min-width: 160px;
}

.search-icon {
  color: #0fb9ff;
  margin-right: 8px;
}

.search-input {
  background: transparent;
  border: none;
  color: var(--text);
  outline: none;
  width: 100%;
  font-size: 0.95em;
}

.clear-btn {
  background: transparent;
  border: none;
  color: #888;
  cursor: pointer;
  padding: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.clear-btn:hover {
  color: #fff;
}

.role-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #071826;
  border: 1px solid rgba(10, 143, 255, 0.12);
  padding: 6px 10px;
  border-radius: 6px;
  min-width: 160px;
}

.role-icon {
  color: #ffa500;
}

.role-select {
  background: transparent;
  border: none;
  color: var(--text);
  outline: none;
  font-size: 0.95em;
}

.counts {
  color: var(--text-muted);
  font-size: 0.9em;
  margin-left: auto;
}

.info-text {
  color: #888;
  font-size: 0.9em;
}

.loading-message,
.error-message {
  padding: 20px;
  text-align: center;
  border-radius: 6px;
  font-weight: bold;
  margin: 10px 0;
}

.loading-message {
  background: #0f3a5c;
  color: #0fb9ff;
  border: 2px solid #0a8fff;
}

.error-message {
  background: #5c0f0f;
  color: #ff6b6b;
  border: 2px solid #ff4444;
}

.champions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 14px;
  max-height: 600px;
  overflow-y: auto;
  padding: 10px;
}

.champions-selector.compact {
  max-width: 380px;
  margin: 0 auto;
}
.champions-selector.compact .champions-grid {
  max-height: 380px;
  gap: 12px;
  justify-content: center;
}
.champions-selector.compact .champion-item {
  min-height: 160px;
}

.champion-item {
  background: linear-gradient(135deg, #0f2438 0%, #0a1428 100%);
  border: 2px solid #0a8fff;
  border-radius: 8px;
  padding: 8px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  min-height: 180px;
  overflow: hidden;
}

.champion-item:hover:not(.disabled) {
  border-color: #0fb9ff;
  background: linear-gradient(135deg, #0a3a5c 0%, #051a28 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(10, 185, 255, 0.4);
}

.champion-item.disabled {
  opacity: 0.4;
  border-color: #555;
  background: #0a1428;
  cursor: not-allowed;
}

.champion-image-container {
  width: 100%;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 6px;
  background: #000;
  margin-bottom: 8px;
}

.champion-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
}

.champion-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-height: 0;
}

.champion-name {
  font-weight: bold;
  color: #f0f0f0;
  font-size: 0.75em;
  word-break: break-word;
  line-height: 1;
}

.champion-tags {
  display: flex;
  gap: 2px;
  justify-content: center;
  flex-wrap: wrap;
}

.tag {
  background: rgba(10, 143, 255, 0.3);
  color: #0fb9ff;
  padding: 1px 4px;
  border-radius: 2px;
  font-size: 0.6em;
  font-weight: bold;
  text-transform: uppercase;
  border: 1px solid #0a8fff;
}

.used-badge {
  position: absolute;
  top: 4px;
  right: 4px;
  background: #28a745;
  color: white;
  padding: 2px 5px;
  border-radius: 3px;
  font-size: 0.65em;
  font-weight: bold;
  box-shadow: 0 2px 8px rgba(40, 167, 69, 0.4);
}

.champions-grid::-webkit-scrollbar {
  width: 8px;
}

.champions-grid::-webkit-scrollbar-track {
  background: #0a1428;
  border-radius: 10px;
}

.champions-grid::-webkit-scrollbar-thumb {
  background: #0a8fff;
  border-radius: 10px;
}

.champions-grid::-webkit-scrollbar-thumb:hover {
  background: #0fb9ff;
}

@media (max-width: 768px) {
  .champions-grid {
    grid-template-columns: repeat(auto-fill, minmax(70px, 1fr));
    gap: 10px;
  }

  .champion-item {
    padding: 6px;
  }

  .champion-name {
    font-size: 0.7em;
  }

  .tag {
    font-size: 0.55em;
  }
}
</style>
