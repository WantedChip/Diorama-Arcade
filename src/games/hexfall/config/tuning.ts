import { Difficulty } from '../types/game';

export const ARENA_TUNING = {
  hexSize: 1.05, // Compact, crisp hexagonal tiles
  platformRadius: 10, // Increased rings -> 331 tiles total (nearly double the tile count!)
  crackDelay: 2.0, // seconds until falling starts after crack
  shockwaveAcceleratedCrackDelay: 0.35, // when stomped while cracked
  fallingAnimationTime: 0.7, // time to visually drop
  collapseWaveInterval: 6.5, // ring collapse every 6.5s to keep pace with 10 rings
  collapseWaveWarning: 1.2, // warning flash seconds before outer ring cracks
  dwellCrackTime: 0.35, // staying on tile cracks it
};

export const MECH_TUNING = {
  radius: 0.65,
  maxMoveSpeed: 7.0,
  acceleration: 26.0,
  deceleration: 20.0,
  passiveDrag: 8.0,
  turnResponsiveness: 14.0,
  mass: 1.0,
  collisionPushFactor: 1.0,
  knockbackFriction: 5.0,
  fallEliminationY: -18.0,
  fallGracePeriod: 0.08, // seconds before falling if tile drops beneath
};

export const CHARGE_TUNING = {
  windupTime: 0.10,
  dashDuration: 0.32,
  dashSpeed: 21.0,
  cooldown: 2.8,
  recoveryTime: 0.55,
  hitRadiusBonus: 0.35,
  knockbackImpulse: 17.0,
  selfRecoilOnHit: 4.0,
  reflectedKnockback: 19.0,
};

export const SHIELD_TUNING = {
  activateTime: 0.05,
  activeWindow: 0.35,
  movementSlow: 0.5,
  cooldownAfterWhiff: 3.4,
  cooldownAfterReflect: 2.6,
  reflectKnockback: 19.0,
};

export const STOMP_TUNING = {
  windupTime: 0.16,
  radius: 2.4,
  cooldown: 4.6,
  knockbackImpulse: 9.0,
  selfPauseTime: 0.28,
  tileCrackRadius: 2.4,
  shieldReduction: 0.35, // 35% knockback reduction if shielding
};

export const CAMERA_TUNING = {
  angle: 55 * (Math.PI / 180), // 55 degrees from horizontal
  distance: 24.0,
  minZoom: 18.0,
  maxZoom: 30.0,
  smoothDamping: 6.0,
  shakeDecay: 7.0,
};

export const DIFFICULTY_PRESETS: Record<Difficulty, {
  reactionTime: number;
  mistakeChance: number;
  aggression: number;
  shieldChance: number;
}> = {
  easy: {
    reactionTime: 0.45,
    mistakeChance: 0.32,
    aggression: 0.6,
    shieldChance: 0.45,
  },
  normal: {
    reactionTime: 0.32,
    mistakeChance: 0.18,
    aggression: 0.85,
    shieldChance: 0.70,
  },
  hard: {
    reactionTime: 0.20,
    mistakeChance: 0.07,
    aggression: 1.1,
    shieldChance: 0.88,
  },
};
