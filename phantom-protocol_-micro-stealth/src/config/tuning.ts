/**
 * Central Tuning Configuration for Phantom Protocol
 * All core gameplay, detection, physics, and mission parameters are configured here.
 */

export const playerTuning = {
  radius: 0.35,
  walkSpeed: 3.2,
  runSpeed: 5.6,
  acceleration: 22.0,
  deceleration: 26.0,
  interactRange: 1.3,
  coinThrowRange: 9.0,
  startingCoins: 3,
};

export const soundTuning = {
  marbleRunRadius: 8.0,
  marbleRunInterval: 0.32,
  coinRadius: 7.5,
  breakerRadius: 6.0,
  ventRadius: 3.2,
  objectiveRadius: 3.0,
};

export const visionTuning = {
  coneAngleDeg: 55,
  coneRange: 8.0,
  darkConeRangeMultiplier: 0.85,
  baseAwarenessGain: 42,
  awarenessDecay: 24,
  suspiciousThreshold: 35,
  alertThreshold: 100,
  darkDetectionMultiplier: 0.55,
  runDetectionMultiplier: 1.35,
  ventDetectionMultiplier: 0.0,
};

export const guardTuning = {
  patrolSpeed: 1.7,
  suspiciousSpeed: 2.4,
  alertSpeed: 4.2,
  headTurnSpeedDeg: 190,
  suspiciousDuration: 5.5,
  captureRadius: 1.0,
  reactionTimeMs: 300,
  stuckTimeout: 1.0,
  sweepMaxAngleDeg: 22,
  sweepSpeed: 1.8,
};

export const missionTuning = {
  breakerUseTime: 0.4,
  ventEnterTime: 0.45,
  ventExitTime: 0.45,
  objectiveStealTime: 0.6,
  extractionTime: 1.2,
  alarmPanelActivationTime: 0.65,
};

export const cameraTuning = {
  fov: 34,
  pitchDeg: 54,
  yawDeg: 45,
  offsetDistance: 13.5, // Total planar and elevation distance
  offsetX: 9.5,
  offsetY: 13.5,
  offsetZ: 9.5,
  followDamping: 5.0,
};
