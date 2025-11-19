import type { TournamentState } from "../types/index";

const STORAGE_KEY = "lol_tournament_state";

export const storageUtils = {
  saveTournament(state: TournamentState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Error saving tournament state:", error);
    }
  },

  loadTournament(): TournamentState | null {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error("Error loading tournament state:", error);
      return null;
    }
  },

  clearTournament(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error("Error clearing tournament state:", error);
    }
  },
};
