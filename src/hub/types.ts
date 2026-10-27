import React from 'react';

export type GameId = 'aetherwake' | 'hexfall' | 'phantom-protocol' | 'scrapline';

export type GameIconName = 'airship' | 'hexagon' | 'eye' | 'magnet';

export interface HubSettings {
  masterVolume: number; // 0-100
  sfxVolume: number; // 0-100
  musicVolume: number; // 0-100
  graphicsQuality: 'low' | 'medium' | 'high';
  screenShake: boolean;
  reducedMotion: boolean;
  colorblindAssist: boolean;
  theme?: 'dark' | 'light';
}

export type HubGameEvent =
  | { type: 'started' }
  | {
      type: 'result';
      result: 'victory' | 'defeat' | 'draw' | 'aborted';
      score?: number;
      durationMs?: number;
      reason?: string;
    }
  | {
      type: 'progress';
      payload?: Record<string, unknown>;
    };

export interface GameMountProps {
  gameId: GameId;
  onExit: () => void;
  onGameEvent?: (event: HubGameEvent) => void;
  settings: HubSettings;
}

export interface GameModule {
  GameComponent: React.ComponentType<GameMountProps>;
}

export interface ControlMatrixItem {
  key: string;
  label: string;
}

export interface GameDefinition {
  id: GameId;
  title: string;
  subtitle: string;
  tagline: string;
  description: string;
  accentColor: string;
  secondaryColor: string;
  icon: GameIconName;
  status: 'playable' | 'prototype' | 'coming-soon';
  path: string;
  controls: string[];
  load: () => Promise<GameModule>;
  specimenCode?: string;
  classification?: string;
  physicsTraits?: string;
  audioProfile?: string;
  controlMatrix?: ControlMatrixItem[];
}

export interface LastPlayedRecord {
  gameId: GameId;
  playedAt: string;
}

export interface LastGameResult {
  gameId: GameId;
  result: 'victory' | 'defeat' | 'draw' | 'aborted';
  score?: number;
  durationMs?: number;
  reason?: string;
  endedAt: string;
}

export interface HubStoredData {
  settings: HubSettings;
  lastPlayed: LastPlayedRecord | null;
  favorites: GameId[];
  results: Record<string, LastGameResult>;
}

export interface HubState {
  settings: HubSettings;
  lastPlayed: LastPlayedRecord | null;
  favorites: GameId[];
  gameResults: Record<string, LastGameResult>;
  setSettings: (partial: Partial<HubSettings>) => void;
  markLastPlayed: (gameId: GameId) => void;
  setGameResult: (gameId: GameId, result: LastGameResult) => void;
  toggleFavorite: (gameId: GameId) => void;
  clearLocalData: () => void;
  resetSettings: () => void;
}

export type GamePageState = 'detail' | 'loading' | 'running' | 'error';
