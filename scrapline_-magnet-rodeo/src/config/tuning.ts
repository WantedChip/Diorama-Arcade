import { CargoType } from '../types/game';

export const MATCH_TUNING = {
  defaultMatchLengthSeconds: 90,
  scoreTarget: 7,
  suddenDeathEnabled: true,
  cargoSpawnInterval: 2.4,
  maxActiveCargo: 5,
  maxHeavyCoresActive: 2,
};

export const ARENA_TUNING = {
  width: 46, // along X
  length: 30, // along Z
  wallHeight: 1.8,
  bayWidth: 8, // along Z
  bayDepth: 6, // along X
  bayTriggerXOffset: 19.5, // trigger plane X
  centralSpawnRadius: 6.5,
};

export const TUG_TUNING = {
  radius: 0.85,
  mass: 2.8,
  maxSpeedUnloaded: 8.0,
  maxSpeedLightCargo: 6.5,
  maxSpeedHeavyCargo: 4.4,
  acceleration: 18.0,
  reverseAcceleration: 12.0,
  drag: 5.8,
  turnRate: 3.4,
  staggerDuration: 0.55,
};

export const BOOST_TUNING = {
  speed: 13.8,
  duration: 0.32,
  cooldown: 2.6,
  impactMultiplier: 1.65,
};

export const TETHER_TUNING = {
  fireRange: 8.2,
  fireArcDeg: 26,
  attachCooldown: 0.45,
  restLength: 2.2,
  maxTetherLength: 9.5,
  springStrength: 36.0,
  damping: 6.8,
  breakDistance: 10.8,
  breakImpactSpeed: 8.2,
};

export interface CargoStats {
  value: number;
  mass: number;
  radius: number;
  drag: number;
  color: string;
  glowColor: string;
  name: string;
}

export const CARGO_TUNING: Record<CargoType, CargoStats> = {
  lightScrap: {
    value: 1,
    mass: 0.65,
    radius: 0.55,
    drag: 4.2,
    color: '#8b8589',
    glowColor: '#94a3b8',
    name: 'Light Scrap',
  },
  goldCell: {
    value: 2,
    mass: 1.05,
    radius: 0.62,
    drag: 3.2, // slightly slippery
    color: '#f59e0b',
    glowColor: '#fbbf24',
    name: 'Gold Cell',
  },
  heavyCore: {
    value: 3,
    mass: 2.1,
    radius: 0.88,
    drag: 7.2,
    color: '#06b6d4',
    glowColor: '#22d3ee',
    name: 'Heavy Core',
  },
};

export const CARGO_SPAWN_WEIGHTS = {
  lightScrap: 0.50,
  goldCell: 0.25,
  heavyCore: 0.25,
};

export const AI_DIFFICULTY_TUNING = {
  easy: {
    reactionTimeMs: 480,
    aimErrorDeg: 8.0,
    boostMistakeChance: 0.25,
    boostAggressiveness: 0.4,
    overcommitChance: 0.2,
    stuckTimeout: 1.4,
    speedMultiplier: 0.88,
  },
  normal: {
    reactionTimeMs: 320,
    aimErrorDeg: 4.0,
    boostMistakeChance: 0.15,
    boostAggressiveness: 0.7,
    overcommitChance: 0.12,
    stuckTimeout: 1.2,
    speedMultiplier: 1.0,
  },
  veteran: {
    reactionTimeMs: 180,
    aimErrorDeg: 1.5,
    boostMistakeChance: 0.05,
    boostAggressiveness: 0.95,
    overcommitChance: 0.04,
    stuckTimeout: 0.9,
    speedMultiplier: 1.06,
  },
};
