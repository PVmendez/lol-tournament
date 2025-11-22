<template>
  <div class="final-page page-container">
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
    <div class="winner-panel">
      <div v-if="showDebug" class="debug-panel">
        <strong>DEBUG: imágenes precarga</strong>
        <div v-if="preloadResults.length === 0">No URLs detectadas (aún)</div>
        <ul>
          <li v-for="r in preloadResults" :key="r.url">
            <code style="word-break: break-all">{{ r.url }}</code> —
            <strong>{{ r.status }}</strong>
          </li>
        </ul>
        <hr />
        <div>
          <strong>winnerChamps (resueltos)</strong>
          <ul>
            <li v-for="(c, i) in winnerChamps" :key="(c as any).id + '-' + i">
              <div>
                <strong>{{ (c as any).id }}</strong> — {{ (c as any).name }}
              </div>
              <div>
                imageUrl:
                <code style="word-break: break-all">{{
                  (c as any).imageUrl || "(none)"
                }}</code>
              </div>
              <div>
                splashUrl:
                <code style="word-break: break-all">{{
                  (c as any).splashUrl || "(none)"
                }}</code>
              </div>
            </li>
          </ul>
        </div>
        <hr />
        <div>
          <strong>matchDetails</strong>
          <ul>
            <li v-for="m in matchDetails" :key="m.matchId">
              <div>
                match: <strong>{{ m.matchId }}</strong> round: {{ m.round }}
              </div>
              <div>
                winnerChampion.id: {{ m.winnerChampion?.id }} imageUrl:
                <code style="word-break: break-all">{{
                  m.winnerChampion?.imageUrl || "(none)"
                }}</code>
              </div>
              <div>
                opponentChampion.id: {{ m.opponentChampion?.id }} imageUrl:
                <code style="word-break: break-all">{{
                  m.opponentChampion?.imageUrl || "(none)"
                }}</code>
              </div>
            </li>
          </ul>
        </div>
        <hr />
        <div>
          <strong>draftStore.state.players</strong>
          <button
            class="btn"
            style="margin-left: 8px"
            @click="
              () => console.log('draftStore players', draftStore.state.players)
            "
          >
            Log to console
          </button>
          <ul>
            <li v-for="p in draftStore.state.players" :key="p.id">
              <div>
                <strong>{{ p.name }}</strong> (id: {{ p.id }})
              </div>
              <div>Picks:</div>
              <ul>
                <li
                  v-for="pc in p.picks"
                  :key="(pc as any).id + '-' + Math.random()"
                >
                  id: {{ (pc as any).id || "(none)" }} — name:
                  {{ (pc as any).name || "(none)" }} — imageUrl:
                  <code style="word-break: break-all">{{
                    (pc as any).imageUrl || "(none)"
                  }}</code>
                  — splashUrl:
                  <code style="word-break: break-all">{{
                    (pc as any).splashUrl || "(none)"
                  }}</code>
                  — used: {{ (pc as any).used ? "yes" : "no" }}
                </li>
              </ul>
            </li>
          </ul>
        </div>
        <hr />
        <div>
          <strong>tournamentState.players (saved)</strong>
          <button
            class="btn"
            style="margin-left: 8px"
            @click="
              () =>
                console.log('tournamentState players', tournamentState?.players)
            "
          >
            Log to console
          </button>
          <ul>
            <li v-for="p in tournamentState?.players || []" :key="p.id">
              <div>
                <strong>{{ p.name }}</strong> (id: {{ p.id }})
              </div>
              <div>
                championUsed:
                <code>{{ JSON.stringify(p.championUsed || []) }}</code>
              </div>
            </li>
          </ul>
        </div>
      </div>
      <h1 class="winner-title">Campeón del Torneo</h1>
      <h2 class="winner-name">{{ winnerName || "Desconocido" }}</h2>

      <div class="winner-stats">
        <div class="stat">
          <div class="stat-value">{{ winnerStats.wins }}</div>
          <div class="stat-label">Victorias</div>
        </div>
        <div class="stat">
          <div class="stat-value">{{ winnerStats.losses }}</div>
          <div class="stat-label">Derrotas</div>
        </div>
        <div class="stat">
          <div class="stat-value">{{ winnerStats.matches }}</div>
          <div class="stat-label">Partidos</div>
        </div>
      </div>

      <div class="content-row">
        <div class="champions-showcase">
          <div class="reveal-area">
            <button
              class="nav-btn"
              @click="
                {
                  currentIndex = Math.max(0, currentIndex - 1);
                  userInteracted();
                }
              "
            >
              ‹
            </button>
            <div class="reveal-holder">
              <RevealCard
                :champion="(winnerChamps[currentIndex] as any) || null"
                :revealing="true"
              />
              <div class="reveal-counter">
                {{ currentIndex + 1 }} / {{ winnerChamps.length }}
              </div>
              <div class="thumbs">
                <div
                  v-for="(c, i) in winnerChamps"
                  :key="c.id + '-' + i + '-thumb'"
                  class="thumb-slot"
                  :class="{ active: i === currentIndex }"
                  @click="
                    {
                      currentIndex = i;
                      userInteracted();
                    }
                  "
                >
                  <ChampionCard :champion="c as any" small />
                </div>
              </div>
            </div>
            <button
              class="nav-btn"
              @click="
                {
                  currentIndex = Math.min(
                    winnerChamps.length - 1,
                    currentIndex + 1
                  );
                  userInteracted();
                }
              "
            >
              ›
            </button>
          </div>
        </div>

        <div class="matches-breakdown">
          <h3>Enfrentamientos</h3>
          <div class="matches-list">
            <div
              v-for="(m, idx) in matchDetails"
              :key="m.matchId"
              class="match-card"
            >
              <div class="epic-match" :data-index="idx">
                <div
                  class="epic-bg"
                  :style="{
                    backgroundImage:
                      'linear-gradient( to bottom, rgba(0,0,0,0.18), rgba(0,0,0,0.6) ), url(' +
                      (m.winnerChampion?.splashUrl ||
                        m.winnerChampion?.imageUrl ||
                        '') +
                      ')',
                  }"
                ></div>
                <img
                  v-if="
                    m.winnerChampion?.splashUrl || m.winnerChampion?.imageUrl
                  "
                  class="epic-bg-img"
                  :src="
                    m.winnerChampion?.splashUrl || m.winnerChampion?.imageUrl
                  "
                  :alt="m.winnerChampion?.name || 'splash'"
                />
                <div class="epic-content">
                  <div class="epic-left">
                    <div class="epic-champ">
                      <ChampionCard :champion="m.winnerChampion as any" />
                      <div class="epic-label">Tu campeón</div>
                    </div>
                  </div>

                  <div class="epic-center">
                    <div class="epic-result" :class="{ win: m.isWin }">
                      <i class="fa-solid fa-crown"></i>
                      <div class="res-text">{{ m.resultLabel }}</div>
                    </div>
                  </div>

                  <div class="epic-right">
                    <div class="opponent-champ">
                      <ChampionCard :champion="m.opponentChampion as any" />
                      <div class="opponent-name">{{ m.opponentName }}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRoute } from "vue-router";
import { storageUtils } from "../utils/storage";
import { computed, ref, onMounted, onUnmounted, nextTick, watch } from "vue";
import ChampionCard from "../components/ChampionCard.vue";
import RevealCard from "../components/RevealCard.vue";
import { draftStore } from "../stores/draftStore";
import { fetchAllChampions } from "../utils/championService";
import gsap from "gsap";

const route = useRoute();

const championsPool = computed(() => draftStore.availableChampions.value || []);

const winnerName = computed(() => {
  return (route.query.winnerName as string) || null;
});

const tournamentState = storageUtils.loadTournament();

const winnerPlayerId = (() => {
  if (winnerName.value && tournamentState) {
    const p = tournamentState.players.find(
      (pl) => pl.name === winnerName.value
    );
    return p ? p.id : null;
  }
  if (tournamentState && tournamentState.matches) {
    const gf = tournamentState.matches.find(
      (m) => m.id && m.id.includes("grand-final")
    );
    return gf ? gf.winner : null;
  }
  return null;
})();

import type { Ref } from "vue";

const matchDetails = computed(() => {
  if (!tournamentState || !winnerPlayerId) return [];
  const wid = winnerPlayerId;
  const myMatches = (tournamentState.matches || [])
    .filter((m) => m.player1 === wid || m.player2 === wid)
    .sort((a, b) => (a.round || 0) - (b.round || 0));
  const pool: any[] = (championsPool as Ref<any[]>).value;
  return myMatches.map((m) => {
    const opponentId = m.player1 === wid ? m.player2 : m.player1;
    const opponent =
      tournamentState.players.find((pl) => pl.id === opponentId) || null;
    const myChampId = m.player1 === wid ? m.champion1 : m.champion2;
    const oppChampId = m.player1 === wid ? m.champion2 : m.champion1;

    const findChampion = (val: string | null) => {
      if (!val) return null;
      const lower = String(val).toLowerCase();
      return (
        pool.find((c) => (c.id || "").toLowerCase() === lower) ||
        pool.find((c) => (c.name || "").toLowerCase() === lower) ||
        (draftStore.state.players || [])
          .flatMap((pl: any) => pl.picks || [])
          .find(
            (pc: any) =>
              (pc && (pc.id || "")).toString().toLowerCase() === lower ||
              (pc && (pc.name || "")).toString().toLowerCase() === lower
          ) ||
        null
      );
    };

    const myChampFound = findChampion(myChampId);
    const oppChampFound = findChampion(oppChampId);
    const myChamp = myChampFound || {
      id: myChampId || "",
      name: myChampId || "-",
      imageUrl: "",
    };
    const oppChamp = oppChampFound || {
      id: oppChampId || "",
      name: oppChampId || "-",
      imageUrl: "",
    };
    const didWin = m.winner === wid;
    return {
      matchId: m.id,
      round: m.round,
      opponentName: opponent ? opponent.name : "TBD",
      winnerChampion: myChamp,
      opponentChampion: oppChamp,
      isWin: didWin,
      resultLabel: didWin ? "Victoria" : "Derrota",
      status: m.status,
    };
  });
});

const winnerStats = computed(() => {
  const rows = (matchDetails as Ref<any[]>).value || [];
  const wins = rows.filter((r) => r.isWin).length;
  const losses = rows.filter((r) => !r.isWin).length;
  const uniqueOpponents = Array.from(
    new Set(rows.map((r) => r.opponentName))
  ).length;
  return { wins, losses, matches: rows.length, uniqueOpponents };
});

const winnerChamps = computed(() => {
  const q = route.query.winnerUsed as string | undefined;
  let ids: string[] = [];
  if (q) {
    try {
      ids = JSON.parse(q) as string[];
    } catch (e) {
      ids = [];
    }
  } else {
    const rows = (matchDetails as Ref<any[]>).value || [];
    ids = rows
      .map((m) => (m.winnerChampion ? (m.winnerChampion as any).id : null))
      .filter(Boolean) as string[];
  }

  const pool = (championsPool as Ref<any[]>).value || [];
  return ids
    .map(
      (id) =>
        pool.find(
          (c: any) =>
            (c.id || "").toLowerCase() === String(id).toLowerCase() ||
            (c.name || "").toLowerCase() === String(id).toLowerCase()
        ) ||
        (draftStore.state.players || [])
          .flatMap((pl: any) => pl.picks || [])
          .find(
            (pc: any) =>
              (pc && (pc.id || "")).toString().toLowerCase() ===
                String(id).toLowerCase() ||
              (pc && (pc.name || "")).toString().toLowerCase() ===
                String(id).toLowerCase()
          ) || {
          id,
          name: id,
          imageUrl: "",
        }
    )
    .filter(Boolean) as { id: string; name: string; imageUrl?: string }[];
});

const currentIndex = ref(0);
const AUTO_MS = 1800;
let autoTimer: number | null = null;

const loadingImages = ref(true);
const preloadResults = ref<
  { url: string; status: "pending" | "ok" | "error" }[]
>([]);

const showDebug = computed(() => {
  const q = route.query.debug as string | undefined;
  return q === "1" || q === "true";
});

watch(
  showDebug,
  (v) => {
    if (!v) return;
    try {
      console.group("FinalPage DEBUG");
      console.log("draftStore.state.players:", draftStore.state.players);
      console.log("tournamentState:", tournamentState);
      console.log("preloadResults:", preloadResults.value);
      console.groupEnd();
    } catch (e) {
      // ignore
    }
  },
  { immediate: true }
);

watch(
  () => route.query.winnerUsed,
  (val) => {
    if (!val) return;
    try {
      console.group("FinalPage WINNER DEBUG");
      console.log("route.query:", route.query);
      console.log(
        "parsed winnerUsed:",
        (() => {
          try {
            return JSON.parse(String(val));
          } catch (e) {
            return String(val);
          }
        })()
      );
      console.log("winnerChamps (computed):", (winnerChamps as any).value);
      console.log("matchDetails (computed):", (matchDetails as any).value);
      console.log("draftStore.state.players:", draftStore.state.players);
      console.groupEnd();
    } catch (e) {
      // ignore
    }
  },
  { immediate: true }
);

function preloadImage(url: string) {
  return new Promise<void>((resolve) => {
    if (!url) return resolve();
    try {
      const img = new Image();
      if (showDebug.value) {
        const existing = preloadResults.value.find((r) => r.url === url);
        if (!existing) preloadResults.value.push({ url, status: "pending" });
        else existing.status = "pending";
      }
      img.onload = () => {
        if (showDebug.value) {
          const r = preloadResults.value.find((x) => x.url === url);
          if (r) r.status = "ok";
        }
        resolve();
      };
      img.onerror = () => {
        if (showDebug.value) {
          const r = preloadResults.value.find((x) => x.url === url);
          if (r) r.status = "error";
        }
        resolve();
      };
      img.src = url;
    } catch (e) {
      resolve();
    }
  });
}

async function preloadAllImages() {
  loadingImages.value = true;
  try {
    const minVisibleMs = 300;
    const start = Date.now();
    const urls = new Set<string>();
    const wc = (winnerChamps as Ref<any[]>).value || [];
    const md = (matchDetails as Ref<any[]>).value || [];

    for (const c of wc) {
      if (!c) continue;
      if (c.splashUrl) urls.add(c.splashUrl);
      if (c.imageUrl) urls.add(c.imageUrl);
    }

    for (const m of md) {
      const w = m.winnerChampion;
      const o = m.opponentChampion;
      if (w) {
        if (w.splashUrl) urls.add(w.splashUrl);
        if (w.imageUrl) urls.add(w.imageUrl);
      }
      if (o) {
        if (o.splashUrl) urls.add(o.splashUrl);
        if (o.imageUrl) urls.add(o.imageUrl);
      }
    }

    try {
      const needRemote = Array.from(urls).length === 0;
      if (needRemote) {
        const remote = await fetchAllChampions();
        for (const c of wc) {
          if (!c) continue;
          const lower = String(c.id || c.name || "").toLowerCase();
          const found = remote.find(
            (r) =>
              (r.id || "").toLowerCase() === lower ||
              (r.name || "").toLowerCase() === lower
          );
          if (found) {
            if (found.splashUrl) urls.add(found.splashUrl);
            if (found.imageUrl) urls.add(found.imageUrl);
          }
        }
        for (const m of md) {
          const w = m.winnerChampion;
          const o = m.opponentChampion;
          if (w) {
            const lower = String(w.id || w.name || "").toLowerCase();
            const found = remote.find(
              (r) =>
                (r.id || "").toLowerCase() === lower ||
                (r.name || "").toLowerCase() === lower
            );
            if (found) {
              if (found.splashUrl) urls.add(found.splashUrl);
              if (found.imageUrl) urls.add(found.imageUrl);
            }
          }
          if (o) {
            const lower = String(o.id || o.name || "").toLowerCase();
            const found = remote.find(
              (r) =>
                (r.id || "").toLowerCase() === lower ||
                (r.name || "").toLowerCase() === lower
            );
            if (found) {
              if (found.splashUrl) urls.add(found.splashUrl);
              if (found.imageUrl) urls.add(found.imageUrl);
            }
          }
        }
      }
    } catch (e) {
      // ignore remote fetch errors - we'll just try to preload whatever URLs we have
    }

    const arr = Array.from(urls).filter(Boolean);
    if (showDebug.value) {
      preloadResults.value = arr.map((u) => ({ url: u, status: "pending" }));
    }
    if (arr.length > 0) {
      await Promise.all(arr.map((u) => preloadImage(u)));
    }
    const elapsed = Date.now() - start;
    if (elapsed < minVisibleMs) {
      await new Promise((r) => setTimeout(r, minVisibleMs - elapsed));
    }
  } finally {
    loadingImages.value = false;
  }
}

function startAuto() {
  stopAuto();
  if ((winnerChamps as any).value.length <= 1) return;
  autoTimer = window.setInterval(() => {
    currentIndex.value =
      (currentIndex.value + 1) % (winnerChamps as any).value.length;
  }, AUTO_MS) as unknown as number;
}

function stopAuto() {
  if (autoTimer !== null) {
    clearInterval(autoTimer);
    autoTimer = null;
  }
}

function userInteracted() {
  stopAuto();
  setTimeout(() => startAuto(), 2500);
}

onMounted(async () => {
  await preloadAllImages();
  startAuto();
  await nextTick();
  try {
    const cards = Array.from(
      document.querySelectorAll(".epic-match")
    ) as HTMLElement[];
    if (cards.length > 0) {
      gsap.fromTo(
        cards,
        { y: 40, opacity: 0, scale: 0.98 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          stagger: 0.12,
          duration: 0.6,
          ease: "power3.out",
        }
      );
    }
  } catch (e) {
    // ignore animation errors
  }
});

watch(
  [
    () =>
      (winnerChamps as Ref<any[]>).value.map(
        (c) => c && (c.splashUrl || c.imageUrl)
      ),
    () =>
      (matchDetails as Ref<any[]>).value.map((m) => [
        m.winnerChampion?.splashUrl || m.winnerChampion?.imageUrl,
        m.opponentChampion?.splashUrl || m.opponentChampion?.imageUrl,
      ]),
  ],
  async () => {
    await preloadAllImages();
    // reset carousel index and restart auto
    currentIndex.value = 0;
    startAuto();
  }
);

onUnmounted(() => {
  stopAuto();
});
</script>

<style scoped>
.final-page {
  min-height: 100vh;
}

.page-container {
  display: flex;
  justify-content: center;
  padding: 36px;
}
.winner-panel {
  display: flex;
  justify-content: center;
  flex-direction: column;
  width: 100%;
  background: linear-gradient(180deg, #07121a, #0a1428);
  border: 1px solid rgba(255, 255, 255, 0.03);
  padding: 22px;
  border-radius: 12px;
}
.winner-title {
  display: flex;
  justify-content: center;
  color: var(--secondary);
  font-weight: 900;
  text-transform: uppercase;
}
.winner-name {
  text-align: center;
  color: var(--primary-light);
  font-size: 1.6rem;
  margin-bottom: 12px;
}
.winner-stats {
  display: flex;
  justify-content: center;
  display: flex;
  gap: 18px;
  margin-bottom: 18px;
}
.stat {
  text-align: center;
}
.stat-value {
  font-weight: 900;
  color: var(--primary-light);
  font-size: 1.25rem;
}
.stat-label {
  color: var(--text-muted);
  font-weight: 700;
}
.champions-showcase {
  display: flex;
  justify-content: center;
  margin: 18px 0;
}
.reveal-area {
  display: flex;
  align-items: center;
  gap: 12px;
}
.reveal-holder {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.reveal-counter {
  color: #9fb8ff;
  margin-top: 8px;
  font-weight: 700;
}
.thumbs {
  display: grid;
  grid-template-columns: repeat(4, 72px);
  gap: 8px;
  margin-top: 12px;
  justify-content: center;
}
.thumb-slot {
  width: 72px;
  height: 72px;
  opacity: 0.85;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}
.thumb-slot.active {
  opacity: 1;
  outline: 2px solid var(--primary);
}

/* Make the inner ChampionCard render as a pure image in the thumbnail strip */
.thumb-slot .champ-card {
  padding: 0;
  border-radius: 8px;
  min-width: 0;
  background: transparent;
  border: none;
  display: block;
}
.thumb-slot .champ-card .info {
  display: none;
}
.thumb-slot .champ-card .thumb {
  width: 64px;
  height: 64px;
  border-radius: 8px;
}
.thumb-slot .champ-card.small {
  padding: 0;
}
.content-row {
  display: flex;
  gap: 18px;
  align-items: center;
}
.champions-showcase {
  flex: 0 0 44%;
}
.matches-breakdown {
  flex: 1 1 56%;
}

.thumb-slot {
  position: relative;
}
.thumb-tooltip {
  position: absolute;
  left: 50%;
  transform: translateX(-50%) translateY(8px);
  bottom: -32px;
  background: rgba(6, 12, 20, 0.9);
  color: var(--text);
  padding: 6px 8px;
  border-radius: 6px;
  font-size: 12px;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition: opacity 160ms ease, transform 160ms ease;
}
.thumb-slot:hover .thumb-tooltip {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}

@media (max-width: 900px) {
  .content-row {
    flex-direction: column;
  }
  .champions-showcase {
    flex: none;
    width: 100%;
  }
  .matches-breakdown {
    flex: none;
    width: 100%;
    margin-top: 18px;
  }
}
.nav-btn {
  background: transparent;
  border: none;
  color: var(--primary);
  font-size: 2rem;
  cursor: pointer;
}
.matches-breakdown {
  margin-top: 22px;
}
.matches-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;
}
.match-card {
  padding: 8px;
  border-radius: 10px;
  min-height: 160px;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.02),
    rgba(255, 255, 255, 0.01)
  );
  border: 1px solid rgba(255, 255, 255, 0.03);
  overflow: hidden;
}
.epic-match {
  position: relative;
  min-height: 160px;
  overflow: hidden;
  border-radius: 8px;
}
.epic-bg {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  filter: saturate(0.95) contrast(0.95) brightness(0.85);
  z-index: 0;
}
.epic-bg-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: 0;
  pointer-events: none;
  opacity: 0.98;
}
.epic-content {
  position: relative;
  z-index: 2;
  display: flex;
  gap: 12px;
  padding: 12px;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.28), rgba(0, 0, 0, 0.46));
  border-radius: 8px;
  align-items: center;
}

.epic-label,
.opponent-name,
.res-text,
.epic-role {
  color: #ffffff;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.6);
  font-weight: 700;
}
.epic-champ .champ-card,
.opponent-champ .champ-card {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.06);
  padding: 6px;
  border-radius: 8px;
}
.opponent-champ .champ-card {
  display: flex;
  align-items: center;
  gap: 8px;
}
.opponent-name {
  margin-top: 6px;
  color: #fff;
  font-weight: 800;
}
.match-card {
  /* increase contrast and padding to ensure content doesn't overlap edges */
  padding: 10px;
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
  gap: 6px;
}
.versus {
  font-weight: 900;
  color: var(--primary);
}

/* loading overlay */
.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(
    180deg,
    rgba(1, 6, 10, 0.6),
    rgba(2, 8, 12, 0.85)
  );
  z-index: 9999;
  pointer-events: auto;
}
.loading-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 18px;
  background: rgba(6, 12, 20, 0.6);
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.04);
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

/* debug panel */
.debug-panel {
  margin-bottom: 12px;
  background: rgba(255, 255, 255, 0.02);
  padding: 8px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.03);
  color: var(--text-muted);
  font-size: 12px;
}
.debug-panel code {
  color: var(--text);
}
</style>
