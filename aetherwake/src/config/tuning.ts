export const FLIGHT_TUNING = {
  maxForwardSpeed: 18,       // m/s base top speed
  maxReverseSpeed: 6,        // m/s slow reverse
  forwardAcceleration: 5.2,  // m/s² thrust ramp-up
  reverseAcceleration: 3.0,  // m/s² slower reverse
  linearDrag: 0.45,          // horizontal damping
  maxClimbSpeed: 5.0,        // m/s vertical ascent
  maxDescendSpeed: 6.0,      // m/s vertical descent
  verticalResponse: 2.5,     // how quickly vertical velocity approaches target
  yawTorque: 2.6,            // rad/s² steering torque
  angularDrag: 2.8,          // turning damping
  maxYawRate: 1.25,          // rad/s turn cap
  speedTurnFactor: 0.20,     // steering authority scales with speed (80% base authority at standstill)
  minAltitude: 3,            // m above arena floor
  maxAltitude: 140,          // m soft ceiling
  bankFactor: 0.35,          // visual bank angle into turns
  pitchFactor: 0.18,         // visual pitch during climb/descent
};

export const WEAPON_DEFAULTS = {
  broadside: {
    range: 220,
    projectileSpeed: 115,
    reloadTime: 2.6,
    damage: 14,
    spreadDeg: 1.6,
    shotsCount: 2,
    gravity: 3.2,
    lifetime: 2.5,
  },
  harpoon: {
    range: 85,
    projectileSpeed: 70,
    reloadTime: 9.0,
    damage: 18,
    tetherDuration: 3.5,
    tetherSlow: 0.35,        // 35% speed penalty
    pullStrength: 3.5,
    gravity: 1.5,
    lifetime: 1.6,
  },
  arcs: {
    starboardStart: 25,
    starboardEnd: 155,
    portStart: 205,
    portEnd: 335,
    harpoonStart: -18,
    harpoonEnd: 18,
  },
};

export const DAMAGE_TUNING = {
  bowMultiplier: 0.65,      // Front armor
  sideMultiplier: 1.0,       // Mid hull
  engineMultiplier: 1.75,    // Engine Bay weak point!
  topMultiplier: 1.05,       // Upper deck
  bottomMultiplier: 0.9,     // Underbelly
  ramBaseDamage: 4,
  ramSpeedFactor: 0.85,
  minRamSpeed: 6.5,
  engineCriticalThreshold: 0.45, // Engine damage impairs speed below 45%
};

export const AI_TUNING = {
  clearSightRange: 260,
  cloudDetectionMultiplier: 0.5,
  memoryDuration: 6.0,
  reactionTimeMs: 280,
  aimErrorDeg: 2.6,
  stuckTimeout: 1.5,
  duelistPreferredRange: 150,
  duelistMinRange: 75,
  duelistMaxRange: 200,
  boarderPreferredRange: 32,
  boarderHarpoonRange: 75,
  avoidanceProbeDistance: 45,
  avoidanceProbeRadius: 7.5,
};

export const ARENA_BOUNDS = {
  minX: -320,
  maxX: 320,
  minZ: -320,
  maxZ: 320,
  minY: 4,
  maxY: 135,
  warningRadius: 280,
};

export const GRAPHICS_PRESETS = {
  low: {
    shadowMapSize: 1024,
    shadows: false,
    particlesCount: 40,
    cloudQuality: 'low',
    bloom: false,
  },
  medium: {
    shadowMapSize: 2048,
    shadows: true,
    particlesCount: 90,
    cloudQuality: 'medium',
    bloom: false,
  },
  high: {
    shadowMapSize: 2048,
    shadows: true,
    particlesCount: 160,
    cloudQuality: 'high',
    bloom: true,
  },
};
