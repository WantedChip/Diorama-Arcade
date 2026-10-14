import { create } from 'zustand';
import { GameId, HubSettings, HubState, LastGameResult } from './types';
import {
  DEFAULT_HUB_SETTINGS,
  DEFAULT_STORED_DATA,
  clearStorage,
  loadStoredData,
  saveStoredData,
} from './storage';

const initialData = loadStoredData();

export const useHubStore = create<HubState>((set, get) => ({
  settings: initialData.settings,
  lastPlayed: initialData.lastPlayed,
  favorites: initialData.favorites,
  gameResults: initialData.results,

  setSettings: (partial: Partial<HubSettings>) => {
    set((state) => {
      const updatedSettings = { ...state.settings, ...partial };
      saveStoredData({
        settings: updatedSettings,
        lastPlayed: state.lastPlayed,
        favorites: state.favorites,
        results: state.gameResults,
      });
      return { settings: updatedSettings };
    });
  },

  markLastPlayed: (gameId: GameId) => {
    set((state) => {
      const record = {
        gameId,
        playedAt: new Date().toISOString(),
      };
      saveStoredData({
        settings: state.settings,
        lastPlayed: record,
        favorites: state.favorites,
        results: state.gameResults,
      });
      return { lastPlayed: record };
    });
  },

  setGameResult: (gameId: GameId, result: LastGameResult) => {
    set((state) => {
      const updatedResults = {
        ...state.gameResults,
        [gameId]: result,
      };
      saveStoredData({
        settings: state.settings,
        lastPlayed: state.lastPlayed,
        favorites: state.favorites,
        results: updatedResults,
      });
      return { gameResults: updatedResults };
    });
  },

  toggleFavorite: (gameId: GameId) => {
    set((state) => {
      const exists = state.favorites.includes(gameId);
      const updatedFavorites = exists
        ? state.favorites.filter((id) => id !== gameId)
        : [...state.favorites, gameId];

      saveStoredData({
        settings: state.settings,
        lastPlayed: state.lastPlayed,
        favorites: updatedFavorites,
        results: state.gameResults,
      });
      return { favorites: updatedFavorites };
    });
  },

  clearLocalData: () => {
    clearStorage();
    set({
      settings: { ...DEFAULT_HUB_SETTINGS },
      lastPlayed: null,
      favorites: [],
      gameResults: {},
    });
  },

  resetSettings: () => {
    set((state) => {
      const reset = { ...DEFAULT_HUB_SETTINGS };
      saveStoredData({
        settings: reset,
        lastPlayed: state.lastPlayed,
        favorites: state.favorites,
        results: state.gameResults,
      });
      return { settings: reset };
    });
  },
}));
