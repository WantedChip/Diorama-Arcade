import { create } from 'zustand';
import { BattlePhase, CameraMode, GraphicsQuality, HUDSnapshot } from '../types/game';
import { audioSystem } from '../game/simulation/AudioSystem';

const DEFAULT_HUD: HUDSnapshot = {
  player: {
    hull: 110,
    maxHull: 110,
    engineIntegrity: 100,
    speed: 0,
    maxSpeed: 18,
    throttle: 0,
    altitude: 40,
    heading: 0,
    pitch: 0,
    roll: 0,
    portReload: 1,
    portReady: true,
    starboardReload: 1,
    starboardReady: true,
    harpoonReload: 1,
    harpoonReady: true,
    enemyInPortArc: false,
    enemyInStarboardArc: false,
    enemyInHarpoonArc: false,
    isTethered: false,
    tetherRemaining: 0,
  },
  enemy: {
    name: 'Vessa Longshot',
    doctrine: 'duelist',
    hull: 115,
    maxHull: 115,
    distance: 180,
    bearing: 0,
    inView: true,
    relativeAltitude: 0,
    isTethered: false,
    hasLineOfSight: true,
    inCloud: false,
    aiState: 'Approach',
  },
  combat: {
    recentHitOnEnemy: false,
    recentHitOnPlayer: false,
    damageDirection: null,
    tetherActive: false,
    outOfBoundsWarning: false,
  },
  stats: {
    shotsFired: 0,
    shotsHit: 0,
    harpoonsHit: 0,
    damageDealt: 0,
    damageTaken: 0,
    rammingHits: 0,
    battleTime: 0,
  },
};

interface AppState {
  phase: BattlePhase;
  selectedPlayerPresetId: string;
  selectedEnemyCaptainId: string;
  selectedArenaId: string;
  cameraMode: CameraMode;
  settings: {
    masterVolume: number;
    sfxVolume: number;
    musicVolume: number;
    graphicsQuality: GraphicsQuality;
    screenShake?: boolean;
    reducedMotion?: boolean;
    colorblindAssist?: boolean;
  };
  battleResult: 'victory' | 'defeat' | null;
  hud: HUDSnapshot;
  battleNonce: number; // Increment to force clean restart of battle simulation
  onExit?: () => void;

  setOnExit: (onExit?: () => void) => void;
  setPhase: (phase: BattlePhase) => void;
  setSelectedPlayerPreset: (id: string) => void;
  setSelectedEnemyCaptain: (id: string) => void;
  setSelectedArena: (id: string) => void;
  setCameraMode: (mode: CameraMode | ((prev: CameraMode) => CameraMode)) => void;
  setSettings: (partial: Partial<AppState['settings']>) => void;
  setBattleResult: (result: 'victory' | 'defeat' | null) => void;
  updateHUD: (snapshot: HUDSnapshot) => void;
  startBattle: () => void;
  restartBattle: () => void;
  togglePause: () => void;
  resetGame: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  phase: 'menu',
  selectedPlayerPresetId: 'kestrel',
  selectedEnemyCaptainId: 'vessa-longshot',
  selectedArenaId: 'zephyr-shallows',
  cameraMode: 'chase',
  settings: {
    masterVolume: 0.8,
    sfxVolume: 0.8,
    musicVolume: 0.6,
    graphicsQuality: 'high',
    screenShake: true,
    reducedMotion: false,
    colorblindAssist: false,
  },
  battleResult: null,
  hud: DEFAULT_HUD,
  battleNonce: 0,
  onExit: undefined,

  setOnExit: (onExit) => set({ onExit }),
  setPhase: (phase) => set({ phase }),
  setSelectedPlayerPreset: (id) => set({ selectedPlayerPresetId: id }),
  setSelectedEnemyCaptain: (id) => set({ selectedEnemyCaptainId: id }),
  setSelectedArena: (id) => set({ selectedArenaId: id }),
  setCameraMode: (modeOrFn) =>
    set((state) => ({
      cameraMode: typeof modeOrFn === 'function' ? modeOrFn(state.cameraMode) : modeOrFn,
    })),
  setSettings: (partial) => {
    const updated = { ...get().settings, ...partial };
    audioSystem.setVolumes(updated.masterVolume, updated.sfxVolume);
    set({ settings: updated });
  },
  setBattleResult: (result) => set({ battleResult: result }),
  updateHUD: (snapshot) => set({ hud: snapshot }),
  startBattle: () => {
    audioSystem.init();
    audioSystem.resume();
    set((state) => ({
      phase: 'battle',
      battleResult: null,
      battleNonce: state.battleNonce + 1,
    }));
  },
  restartBattle: () => {
    audioSystem.init();
    audioSystem.resume();
    set((state) => ({
      phase: 'battle',
      battleResult: null,
      battleNonce: state.battleNonce + 1,
    }));
  },
  togglePause: () => {
    const current = get().phase;
    if (current === 'battle') {
      audioSystem.stopEngine();
      set({ phase: 'paused' });
    } else if (current === 'paused') {
      set({ phase: 'battle' });
    }
  },
  resetGame: () => {
    audioSystem.stopEngine();
    set({
      phase: 'menu',
      battleResult: null,
      hud: DEFAULT_HUD,
    });
  },
}));
