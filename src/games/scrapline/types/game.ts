export type Vec3 = {
  x: number;
  y: number;
  z: number;
};

export type Vec2 = {
  x: number;
  z: number;
};

export type CargoType = 'lightScrap' | 'heavyCore' | 'goldCell';

export type TetherState = 'none' | 'attached' | 'strained' | 'broken';

export type MatchPhase =
  | 'menu'
  | 'countdown'
  | 'match'
  | 'paused'
  | 'suddenDeath'
  | 'victory'
  | 'defeat';

export type AIDifficulty = 'easy' | 'normal' | 'veteran';

export interface CargoRuntime {
  id: string;
  type: CargoType;
  position: Vec3;
  velocity: Vec3;
  rotation: number;
  rotationSpeed: number;
  mass: number;
  radius: number;
  drag: number;
  value: number;
  active: boolean;
  scoringState?: 'none' | 'scoringPlayer' | 'scoringAI';
  scoreAnimTime?: number;
  tetheredByPlayer: boolean;
  tetheredByAI: boolean;
}

export interface TugRuntime {
  id: string;
  isPlayer: boolean;
  position: Vec3;
  velocity: Vec3;
  heading: number; // in radians
  targetHeading?: number;
  staggerTime: number;
  boostCooldown: number;
  boostActiveTime: number;
  tetherTargetId: string | null;
  tetherCooldown: number;
  score: number;
  stats: {
    cargoScored: number;
    pointsScored: number;
    tethersBroken: number;
    steals: number;
    hardHits: number;
  };
}

export interface TetherRuntime {
  ownerId: string;
  isPlayer: boolean;
  cargoId: string;
  length: number;
  maxLength: number;
  strain: number; // 0 to 1
  active: boolean;
}

export interface ParticleEffect {
  id: string;
  type: 'spark' | 'smoke' | 'scoreBurst' | 'tetherSnap' | 'boostFlame';
  position: Vec3;
  velocity: Vec3;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface GameEventMessage {
  id: string;
  text: string;
  type: 'info' | 'score' | 'steal' | 'warning' | 'stagger';
  time: number;
}

export interface HUDState {
  matchPhase: MatchPhase;
  countdownValue: number;
  playerScore: number;
  aiScore: number;
  scoreTarget: number;
  timeRemaining: number;
  isSuddenDeath: boolean;
  playerBoostReady: boolean;
  playerBoostCooldownPct: number;
  playerIsBoosting: boolean;
  playerIsStaggered: boolean;
  playerTetherActive: boolean;
  playerTetherStrain: number;
  playerTargetedCargo: CargoType | null;
  contestedCargoId: string | null;
  recentMessages: GameEventMessage[];
  stats: {
    playerCargoScored: number;
    aiCargoScored: number;
    steals: number;
    hardHits: number;
    tetherBreaks: number;
  };
}

export interface GameSettings {
  masterVolume: number;
  sfxVolume: number;
  cameraShake: number;
  difficulty: AIDifficulty;
  showControlsHint: boolean;
}
