import { reactive, computed } from "vue";
import { CHAMPIONS, DEFAULT_PLAYER_NAMES } from "../data/champions";
import { storageUtils } from "../utils/storage";
import type { Champion } from "../types";
import { fetchAllChampions } from "../utils/championService";

export function useDraftStore() {
  const state = reactive({
    players: [] as { id: string; name: string; picks: Champion[] }[],
    currentRound: 0,
    totalRounds: 5,
    roundOrder: [] as string[],
    currentPickIndex: 0,
    chosenChampionIds: new Set<string>(),
    lastRevealed: null as Champion | null,
    completed: false,
    remoteChampionMap: {} as Record<string, Partial<Champion>>,
    remoteChampionList: [] as Champion[],
  });

  function _makePlayers() {
    const names = DEFAULT_PLAYER_NAMES.slice(0, 8);
    return names.map((n, i) => ({
      id: `p${i + 1}`,
      name: n,
      picks: [] as Champion[],
    }));
  }

  function _randomOrder(): string[] {
    const ids = state.players.map((p) => p.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    }
    return ids;
  }

  async function startDraft(
    initialPlayers?: { id: string; name: string }[]
  ): Promise<void> {
    if (initialPlayers && initialPlayers.length > 0) {
      state.players = initialPlayers.map((p) => ({
        id: p.id,
        name: p.name,
        picks: [],
      }));
    } else {
      try {
        const saved = storageUtils.loadTournament();
        if (saved && saved.players && saved.players.length > 0) {
          state.players = saved.players.map((p) => ({
            id: p.id,
            name: p.name,
            picks: [],
          }));
        } else {
          state.players = _makePlayers();
        }
      } catch (err) {
        state.players = _makePlayers();
      }
    }
    state.currentRound = 1;
    state.roundOrder = _randomOrder();
    state.currentPickIndex = 0;
    state.chosenChampionIds = new Set();
    state.lastRevealed = null;
    state.completed = false;

    try {
      const remote = await fetchAllChampions();
      const map: Record<string, Partial<Champion>> = {};
      const remoteList: Champion[] = [];
      const urlsToPreload: string[] = [];
      for (const r of remote) {
        const key = (r.id || "").toLowerCase();
        map[key] = {
          imageUrl: r.imageUrl,
          splashUrl: r.splashUrl,
        } as Partial<Champion>;
        remoteList.push({
          id: key,
          key: r.key || "",
          name: r.name || "",
          title: r.title || "",
          image: r.image || "",
          imageUrl: r.imageUrl || "",
          splash: r.splash || "",
          splashUrl: r.splashUrl || "",
          tags: r.tags || [],
        } as Champion);
        if (r.imageUrl) urlsToPreload.push(r.imageUrl);
        if (r.splashUrl) urlsToPreload.push(r.splashUrl);
      }
      state.remoteChampionMap = map;
      state.remoteChampionList = remoteList;

      await Promise.allSettled(
        urlsToPreload.map(
          (u) =>
            new Promise((res) => {
              const img = new Image();
              img.onload = () => res(true);
              img.onerror = () => res(false);
              img.src = u;
            })
        )
      );
    } catch (err) {
      console.warn("Could not fetch or preload remote champion images:", err);
    }
  }

  const availableChampions = computed(() => {
    const source =
      state.remoteChampionList && state.remoteChampionList.length > 0
        ? state.remoteChampionList
        : CHAMPIONS;
    return source
      .filter((c) => !state.chosenChampionIds.has(c.id))
      .map((c) => {
        const remote = state.remoteChampionMap[c.id];
        if (!remote) return c;
        return {
          ...c,
          imageUrl: (remote.imageUrl as string) || c.imageUrl,
          splashUrl: (remote.splashUrl as string) || (c as any).splashUrl || "",
        } as Champion;
      });
  });

  function pickRandomChampionForCurrentPlayer() {
    if (state.completed) return null;
    const available = availableChampions.value;
    if (available.length === 0) return null;
    const idx = Math.floor(Math.random() * available.length);
    const champ = available[idx];
    if (!champ) return null;
    const playerId = state.roundOrder[state.currentPickIndex];
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return null;
    (champ as any).used = !!(champ as any).used;
    player.picks.push(champ);
    state.chosenChampionIds.add(champ.id);
    state.lastRevealed = champ;

    state.currentPickIndex += 1;

    if (state.currentPickIndex >= state.players.length) {
      if (state.currentRound >= state.totalRounds) {
        state.completed = true;
      } else {
        state.currentRound += 1;
        state.roundOrder = _randomOrder();
        state.currentPickIndex = 0;
      }
    }

    return champ;
  }

  function pickChampionForCurrentPlayer(championId: string) {
    if (state.completed) return null;
    if (state.chosenChampionIds.has(championId)) return null;
    const champ =
      (availableChampions.value || []).find((c) => c.id === championId) ||
      CHAMPIONS.find((c) => c.id === championId) ||
      null;
    if (!champ) return null;
    const playerId = state.roundOrder[state.currentPickIndex];
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return null;
    (champ as any).used = !!(champ as any).used;
    player.picks.push(champ);
    state.chosenChampionIds.add(championId);
    state.lastRevealed = champ;

    state.currentPickIndex += 1;

    if (state.currentPickIndex >= state.players.length) {
      if (state.currentRound >= state.totalRounds) {
        state.completed = true;
      } else {
        state.currentRound += 1;
        state.roundOrder = _randomOrder();
        state.currentPickIndex = 0;
      }
    }

    return champ;
  }

  function getPlayerById(id: string) {
    return state.players.find((p) => p.id === id) || null;
  }

  const currentPlayerId = computed(
    () => state.roundOrder[state.currentPickIndex] || null
  );

  const summary = computed(() => ({
    players: state.players,
    round: state.currentRound,
    pickIndex: state.currentPickIndex,
    completed: state.completed,
  }));

  const draftPicks = computed(() => {
    const map: Record<string, { id: string; used: boolean }[]> = {};
    for (const p of state.players) {
      const playerUsed = new Set<string>((p as any).championUsed || []);
      map[p.id] = (p.picks || []).map((pc) => {
        let cid = "";
        if (!pc) cid = "";
        else if (typeof pc === "string") cid = pc;
        else cid = (pc as any).id || (pc as any).name || "";
        const usedFlag = !!(
          ((pc as any) && (pc as any).used) ||
          playerUsed.has(cid)
        );
        return { id: String(cid), used: usedFlag };
      });
    }
    return map;
  });

  function loadFrom(draftData: any) {
    if (!draftData || !draftData.players) return;
    try {
      // If we don't have the remote champion list yet, fetch it asynchronously
      // and populate state.remoteChampionMap/remoteChampionList so saved picks
      // can be enriched with imageUrl/splashUrl when available.
      if (!state.remoteChampionList || state.remoteChampionList.length === 0) {
        fetchAllChampions()
          .then((remote) => {
            const map: Record<string, Partial<Champion>> = {};
            const remoteList: Champion[] = [];
            for (const r of remote) {
              const key = (r.id || "").toLowerCase();
              map[key] = {
                imageUrl: r.imageUrl,
                splashUrl: r.splashUrl,
              } as Partial<Champion>;
              remoteList.push({
                id: key,
                key: r.key || "",
                name: r.name || "",
                title: r.title || "",
                image: r.image || "",
                imageUrl: r.imageUrl || "",
                splash: r.splash || "",
                splashUrl: r.splashUrl || "",
                tags: r.tags || [],
              } as Champion);
            }
            state.remoteChampionMap = map;
            state.remoteChampionList = remoteList;

            // Enrich any already-loaded player picks with remote URLs
            for (const pl of state.players) {
              for (const pc of pl.picks) {
                if (!pc) continue;
                const lower = String(
                  (pc as any).id || (pc as any).name || ""
                ).toLowerCase();
                const found = remoteList.find(
                  (r) =>
                    (r.id || "").toLowerCase() === lower ||
                    (r.name || "").toLowerCase() === lower
                );
                if (found) {
                  (pc as any).imageUrl =
                    (pc as any).imageUrl || found.imageUrl || "";
                  (pc as any).splashUrl =
                    (pc as any).splashUrl || found.splashUrl || "";
                }
              }
            }
          })
          .catch(() => {
            /* ignore remote fetch errors during loadFrom */
          });
      }
      const savedTournament = storageUtils.loadTournament();
      const tournamentPlayers = savedTournament?.players || null;

      // helper: resolve an id or partial pick into a full Champion object (with imageUrl/splashUrl when available)
      const resolveChampion = (val: any) => {
        if (!val) return null;
        const idOrName = (
          typeof val === "string" ? val : val.id || val.name || ""
        ).toString();
        const lower = idOrName.toLowerCase();
        // prefer remote list (fetched from Data Dragon)
        let found = state.remoteChampionList.find(
          (c) =>
            (c.id || "").toLowerCase() === lower ||
            (c.name || "").toLowerCase() === lower
        );
        if (!found) {
          found = CHAMPIONS.find(
            (c) =>
              (c.id || "").toLowerCase() === lower ||
              (c.name || "").toLowerCase() === lower
          );
        }
        if (found) {
          // ensure we attach remote urls when available
          const remote =
            state.remoteChampionMap[(found.id || "").toLowerCase()];
          return {
            id: found.id,
            key: (found as any).key || "",
            name: found.name || idOrName,
            title: (found as any).title || "",
            image: (found as any).image || "",
            imageUrl:
              (remote && remote.imageUrl) || (found as any).imageUrl || "",
            splash: (found as any).splash || "",
            splashUrl:
              (remote && remote.splashUrl) || (found as any).splashUrl || "",
            tags: (found as any).tags || [],
          } as Champion;
        }
        // fallback minimal object
        return {
          id: idOrName,
          name: idOrName,
          imageUrl: "",
          splashUrl: "",
          tags: [],
        } as unknown as Champion;
      };

      if (
        tournamentPlayers &&
        tournamentPlayers.length === draftData.players.length
      ) {
        const nameToId = new Map<string, string>();
        for (const tp of tournamentPlayers) nameToId.set(tp.name, tp.id);

        state.players = draftData.players.map((p: any, idx: number) => {
          const targetId = nameToId.get(p.name) || p.id || `p${idx + 1}`;
          const picks: any[] = [];
          for (const pc of p.picks || []) {
            if (!pc) continue;
            const used = !!(pc && (pc as any).used);
            const resolved = resolveChampion(pc);
            if (resolved) {
              (resolved as any).used = used;
              picks.push(resolved);
            }
          }
          return {
            id: targetId,
            name: p.name,
            picks,
          };
        });
      } else {
        state.players = draftData.players.map((p: any) => {
          const picks: any[] = [];
          for (const pc of p.picks || []) {
            if (!pc) continue;
            const used = !!(pc && (pc as any).used);
            const resolved = resolveChampion(pc);
            if (resolved) {
              (resolved as any).used = used;
              picks.push(resolved);
            }
          }
          return {
            id: p.id,
            name: p.name,
            picks,
          };
        });
      }

      state.chosenChampionIds = new Set<string>();
      for (const pl of state.players) {
        for (const pick of pl.picks) {
          let pid: string | undefined;
          if (!pick) continue;
          pid = (pick as any).id || (pick as any).name;
          if (pid) state.chosenChampionIds.add(String(pid));
        }
      }

      state.currentRound = draftData.currentRound || state.currentRound;
      state.currentPickIndex = draftData.currentPickIndex || 0;
      state.completed = !!draftData.completed || state.completed;
    } catch (err) {
      console.warn("draftStore.loadFrom: invalid draft data", err);
    }
  }

  function markPickUsed(playerId: string, championId: string) {
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return;
    const target = String(championId || "").toLowerCase();
    for (const pc of player.picks) {
      if (!pc) continue;
      const cid =
        typeof pc === "string" ? pc : (pc as any).id || (pc as any).name || "";
      if (String(cid).toLowerCase() === target) {
        try {
          (pc as any).used = true;
        } catch (e) {
          // fallback: replace the pick object with a normalized one
          const idx = player.picks.indexOf(pc as any);
          if (idx !== -1)
            player.picks.splice(idx, 1, { id: String(cid), used: true } as any);
        }
      }
    }
  }

  function markPickUnused(playerId: string, championId: string) {
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return;
    const target = String(championId || "").toLowerCase();
    for (const pc of player.picks) {
      if (!pc) continue;
      const cid =
        typeof pc === "string" ? pc : (pc as any).id || (pc as any).name || "";
      if (String(cid).toLowerCase() === target) {
        try {
          (pc as any).used = false;
        } catch (e) {
          const idx = player.picks.indexOf(pc as any);
          if (idx !== -1)
            player.picks.splice(idx, 1, {
              id: String(cid),
              used: false,
            } as any);
        }
      }
    }
  }

  return {
    state,
    startDraft,
    pickRandomChampionForCurrentPlayer,
    pickChampionForCurrentPlayer,
    availableChampions,
    getPlayerById,
    currentPlayerId,
    summary,
    draftPicks,
    loadFrom,
    markPickUsed,
    markPickUnused,
    resetDraft: () => {
      state.players = [];
      state.currentRound = 0;
      state.roundOrder = [];
      state.currentPickIndex = 0;
      state.chosenChampionIds = new Set<string>();
      state.lastRevealed = null;
      state.completed = false;
      state.remoteChampionMap = {};
      state.remoteChampionList = [];
    },
  };
}

export const draftStore = useDraftStore();
