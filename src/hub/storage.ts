import { HubSettings, HubStoredData } from './types';

export const STORAGE_KEY = 'diorama-arcade:v1';

export const DEFAULT_HUB_SETTINGS: HubSettings = {
  masterVolume: 80,
  sfxVolume: 80,
  musicVolume: 60,
  graphicsQuality: 'medium',
  screenShake: true,
  reducedMotion: false,
  colorblindAssist: false,
  theme: 'dark',
};

export const DEFAULT_STORED_DATA: HubStoredData = {
  settings: DEFAULT_HUB_SETTINGS,
  lastPlayed: null,
  favorites: [],
  results: {},
};

function isLocalStorageAvailable(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  try {
    const testKey = '__diorama_storage_test__';
    window.localStorage.setItem(testKey, testKey);
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function loadStoredData(): HubStoredData {
  if (!isLocalStorageAvailable()) {
    return { ...DEFAULT_STORED_DATA };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_STORED_DATA };
    }

    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return { ...DEFAULT_STORED_DATA };
    }

    // Validate and merge settings
    const rawSettings = parsed.settings || {};
    const settings: HubSettings = {
      masterVolume:
        typeof rawSettings.masterVolume === 'number' && rawSettings.masterVolume >= 0 && rawSettings.masterVolume <= 100
          ? rawSettings.masterVolume
          : DEFAULT_HUB_SETTINGS.masterVolume,
      sfxVolume:
        typeof rawSettings.sfxVolume === 'number' && rawSettings.sfxVolume >= 0 && rawSettings.sfxVolume <= 100
          ? rawSettings.sfxVolume
          : DEFAULT_HUB_SETTINGS.sfxVolume,
      musicVolume:
        typeof rawSettings.musicVolume === 'number' && rawSettings.musicVolume >= 0 && rawSettings.musicVolume <= 100
          ? rawSettings.musicVolume
          : DEFAULT_HUB_SETTINGS.musicVolume,
      graphicsQuality: ['low', 'medium', 'high'].includes(rawSettings.graphicsQuality)
        ? rawSettings.graphicsQuality
        : DEFAULT_HUB_SETTINGS.graphicsQuality,
      screenShake:
        typeof rawSettings.screenShake === 'boolean'
          ? rawSettings.screenShake
          : DEFAULT_HUB_SETTINGS.screenShake,
      reducedMotion:
        typeof rawSettings.reducedMotion === 'boolean'
          ? rawSettings.reducedMotion
          : DEFAULT_HUB_SETTINGS.reducedMotion,
      colorblindAssist:
        typeof rawSettings.colorblindAssist === 'boolean'
          ? rawSettings.colorblindAssist
          : DEFAULT_HUB_SETTINGS.colorblindAssist,
      theme: rawSettings.theme === 'light' ? 'light' : 'dark',
    };

    // Validate lastPlayed
    let lastPlayed = null;
    if (
      parsed.lastPlayed &&
      typeof parsed.lastPlayed === 'object' &&
      typeof parsed.lastPlayed.gameId === 'string' &&
      typeof parsed.lastPlayed.playedAt === 'string'
    ) {
      lastPlayed = parsed.lastPlayed;
    }

    // Validate favorites
    const favorites = Array.isArray(parsed.favorites)
      ? parsed.favorites.filter((f: unknown): f is string => typeof f === 'string')
      : [];

    // Validate results
    const results =
      parsed.results && typeof parsed.results === 'object' && !Array.isArray(parsed.results)
        ? parsed.results
        : {};

    return {
      settings,
      lastPlayed,
      favorites,
      results,
    };
  } catch (err) {
    console.warn('[Diorama Hub] Failed to parse localStorage data, falling back to defaults:', err);
    return { ...DEFAULT_STORED_DATA };
  }
}

export function saveStoredData(data: HubStoredData): void {
  if (!isLocalStorageAvailable()) return;

  try {
    const serialized = JSON.stringify(data);
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch (err) {
    console.warn('[Diorama Hub] Failed to save data to localStorage:', err);
  }
}

export function clearStorage(): void {
  if (!isLocalStorageAvailable()) return;

  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.warn('[Diorama Hub] Failed to clear localStorage:', err);
  }
}
