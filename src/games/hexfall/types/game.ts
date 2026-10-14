export type Vec3 = {
  x: number;
  y: number;
  z: number;
};

export type AxialCoord = {
  q: number;
  r: number;
};

export type TileState = 'intact' | 'cracked' | 'falling' | 'gone';

export type MechState =
  | 'active'
  | 'charging'
  | 'recovering'
  | 'shielding'
  | 'stomping'
  | 'staggered'
  | 'falling'
  | 'eliminated';

export type AbilityId = 'charge' | 'shield' | 'stomp';

export type BattlePhase =
  | 'menu'
  | 'countdown'
  | 'battle'
  | 'paused'
  | 'victory'
  | 'defeat';

export type Difficulty = 'easy' | 'normal' | 'hard';

export interface TileRuntime {
  id: string;
  coord: AxialCoord;
  state: TileState;
  stateTime: number;
  fallDelay: number;
  worldPosition: Vec3;
  fallSpeed: number;
  rotationOffset: Vec3;
  dwellTimer: number;
  isCollapseWarning?: boolean;
}

export interface AbilityRuntime {
  id: AbilityId;
  cooldownRemaining: number;
  cooldownMax: number;
  activeTime: number;
  isActive: boolean;
  windupRemaining: number;
}

export interface MechRuntime {
  id: string;
  name: string;
  isPlayer: boolean;
  state: MechState;
  stateTimer: number;
  position: Vec3;
  velocity: Vec3;
  facing: number; // angle in radians
  targetFacing: number;
  color: string;
  abilities: Record<AbilityId, AbilityRuntime>;
  supported: boolean;
  eliminated: boolean;
  kills: number;
  parries: number;
  stomps: number;
  currentTile: AxialCoord | null;
  chargeDirection?: { x: number; z: number };
}

export interface ControlState {
  moveX: number;
  moveZ: number;
  chargePressed: boolean;
  shieldPressed: boolean;
  stompPressed: boolean;
  pausePressed: boolean;
}

export interface GameSettings {
  masterVolume: number;
  sfxVolume: number;
  cameraShake: number;
  aiCount: number;
  difficulty: Difficulty;
}

export interface BattleStats {
  duration: number;
  eliminations: number;
  parriesLanded: number;
  stompsUsed: number;
  tilesDestroyed: number;
  winnerName: string;
  winnerIsPlayer: boolean;
}

export interface MatchSnapshot {
  phase: BattlePhase;
  countdown: number;
  aliveCount: number;
  totalMechs: number;
  collapseTimer: number;
  collapseWarning: boolean;
  playerState: {
    state: MechState;
    abilities: Record<AbilityId, { remaining: number; max: number; ready: boolean; active: boolean }>;
    onDangerTile: boolean;
    nearEdge: boolean;
    kills: number;
  } | null;
  recentEventText?: string;
}
