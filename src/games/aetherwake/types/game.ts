export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type ShipSide = 'port' | 'starboard';
export type WeaponType = 'broadside' | 'harpoon';
export type AIDoctrine = 'duelist' | 'boarder';
export type BattlePhase = 'menu' | 'shipSelect' | 'battle' | 'paused' | 'victory' | 'defeat';
export type CameraMode = 'chase' | 'tactical';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type HitZone = 'bow' | 'mid' | 'engine' | 'upper' | 'underbelly';

export interface WeaponConfig {
  id: string;
  name: string;
  type: WeaponType;
  side?: ShipSide;
  range: number;
  projectileSpeed: number;
  reloadTime: number;
  damage: number;
  arcStartDeg: number;
  arcEndDeg: number;
  spreadDeg: number;
  shotsCount: number;
}

export interface ShipVisualTheme {
  primary: string;
  secondary: string;
  accent: string;
  glow: string;
}

export interface ShipConfig {
  id: string;
  name: string;
  tagline: string;
  role: string;
  hull: number;
  maxSpeed: number;
  reverseSpeed: number;
  acceleration: number;
  yawTorque: number;
  climbSpeed: number;
  descendSpeed: number;
  armorFront: number;
  armorSide: number;
  armorRear: number;
  weapons: WeaponConfig[];
  visualTheme: ShipVisualTheme;
}

export interface AICaptainConfig {
  id: string;
  name: string;
  title: string;
  avatar: string;
  doctrine: AIDoctrine;
  description: string;
  tactics: string[];
  preferredRange: number;
  aggression: number;
  caution: number;
  aimErrorDeg: number;
  reactionTimeMs: number;
  usesHarpoon: boolean;
  prefersRam: boolean;
  shipConfig: ShipConfig;
}

export interface ProjectileRuntime {
  id: string;
  ownerId: string;
  type: WeaponType;
  position: Vec3;
  velocity: Vec3;
  damage: number;
  lifetime: number;
  maxLifetime: number;
  active: boolean;
  color?: string;
  isHarpoon?: boolean;
}

export interface TetherState {
  active: boolean;
  sourceId: string;
  targetId: string;
  remainingDuration: number;
  maxDuration: number;
  slowFactor: number;
  pullStrength: number;
}

export interface VisualEffect {
  id: string;
  type: 'muzzle' | 'spark' | 'smoke' | 'explosion' | 'hitNumber' | 'cloudPuff';
  position: Vec3;
  color?: string;
  scale?: number;
  lifetime: number;
  maxLifetime: number;
  text?: string;
}

export interface IslandCollider {
  type: 'cylinder' | 'sphere' | 'box';
  center: Vec3;
  radius: number;
  height?: number;
  size?: Vec3;
}

export interface CloudVolume {
  id: string;
  position: Vec3;
  radius: number;
  density: number;
}

export interface ArenaTheme {
  skyColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  ambientColor: string;
  floorColor: string;
  accentGlow?: string;
}

export interface ArenaLayout {
  id: string;
  name: string;
  tagline?: string;
  description?: string;
  difficulty?: 'Standard' | 'Challenging' | 'Hazardous';
  weather?: string;
  tacticalNote?: string;
  theme?: ArenaTheme;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number };
  islands: {
    id: string;
    name: string;
    position: Vec3;
    scale: Vec3;
    radius: number;
    height: number;
    colorScheme: string;
    features: ('ruinPillars' | 'brokenArch' | 'crystalBeacon' | 'crumbledTower' | 'canyonCliff' | 'magmaVents' | 'ironCitadel' | 'skyBridge')[];
    colliders: IslandCollider[];
  }[];
  clouds: CloudVolume[];
}

export interface HUDSnapshot {
  player: {
    hull: number;
    maxHull: number;
    engineIntegrity: number;
    speed: number;
    maxSpeed: number;
    throttle: number;
    altitude: number;
    heading: number;
    pitch: number;
    roll: number;
    portReload: number;
    portReady: boolean;
    starboardReload: number;
    starboardReady: boolean;
    harpoonReload: number;
    harpoonReady: boolean;
    enemyInPortArc: boolean;
    enemyInStarboardArc: boolean;
    enemyInHarpoonArc: boolean;
    isTethered: boolean;
    tetherRemaining: number;
  };
  enemy: {
    name: string;
    doctrine: AIDoctrine;
    hull: number;
    maxHull: number;
    distance: number;
    bearing: number;
    inView: boolean;
    relativeAltitude: number;
    isTethered: boolean;
    hasLineOfSight: boolean;
    inCloud: boolean;
    aiState: string;
  };
  combat: {
    recentHitOnEnemy: boolean;
    recentHitOnPlayer: boolean;
    damageDirection: number | null;
    tetherActive: boolean;
    outOfBoundsWarning: boolean;
  };
  stats: {
    shotsFired: number;
    shotsHit: number;
    harpoonsHit: number;
    damageDealt: number;
    damageTaken: number;
    rammingHits: number;
    battleTime: number;
  };
}

export interface GameMountSettings {
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  graphicsQuality: 'low' | 'medium' | 'high';
  screenShake: boolean;
  reducedMotion: boolean;
  colorblindAssist: boolean;
}

export interface GameMountProps {
  gameId: string;
  onExit: () => void;
  onGameEvent?: (event: any) => void;
  settings: GameMountSettings;
}
