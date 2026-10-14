import type { HubGameEvent } from '../../../hub/types';

export type Vec2 = {
  x: number;
  z: number;
};

export type Vec3 = {
  x: number;
  y: number;
  z: number;
};

export type SurfaceMaterial = 'marble' | 'carpet' | 'metal' | 'helipad';

export type GuardState =
  | 'patrol'
  | 'suspicious'
  | 'alert'
  | 'investigating'
  | 'returningToPatrol'
  | 'activatingAlarm'
  | 'capturing';

export type PlayerState =
  | 'idle'
  | 'moving'
  | 'running'
  | 'interacting'
  | 'throwingCoin'
  | 'inVent'
  | 'extracting'
  | 'captured'
  | 'failed'
  | 'success';

export type SoundEventType =
  | 'footstepRun'
  | 'coin'
  | 'breaker'
  | 'ventEnter'
  | 'ventExit'
  | 'objective'
  | 'guardAlert';

export interface SoundEvent {
  id: string;
  position: Vec3;
  radius: number;
  loudness: number;
  duration: number;
  elapsed: number;
  sourceType: SoundEventType;
}

export interface WallSegment {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  height?: number;
  thickness?: number;
  isGlass?: boolean;
}

export interface FloorZone {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  surface: SurfaceMaterial;
  roomId: string;
}

export interface RoomZone {
  id: string;
  name: string;
  lightsOn: boolean;
  baseLightIntensity: number;
  darkLightIntensity: number;
  detectionMultiplier: number;
  breakerId?: string;
  color: string;
}

export interface VentLink {
  id: string;
  enterPosition: Vec3;
  exitPosition: Vec3;
  name: string;
}

export interface Breaker {
  id: string;
  name: string;
  roomId: string;
  position: Vec3;
  normal: Vec3;
  used: boolean;
}

export interface AlarmPanel {
  id: string;
  name: string;
  position: Vec3;
  normal: Vec3;
  navNodeId: string;
  activated: boolean;
  activationProgress: number; // 0 to 1
}

export interface NavNode {
  id: string;
  position: Vec2;
  neighbors: string[];
}

export interface GuardConfig {
  id: string;
  name: string;
  patrolRoute: string[]; // sequence of nav node IDs
  coneAngleDeg: number;
  coneRange: number;
  hearingRadius: number;
  reactionTimeMs: number;
}

export interface GuardSim {
  id: string;
  name: string;
  position: Vec3;
  rotationY: number; // in radians
  targetRotationY: number;
  state: GuardState;
  awareness: number; // 0 to 100
  speed: number;
  patrolRoute: string[];
  patrolIndex: number;
  currentPath: Vec2[];
  pathTargetIndex: number;
  investigationTarget: Vec3 | null;
  suspiciousTimer: number;
  alarmActivationTimer: number;
  hasDrawnWeapon: boolean;
  flashlightSweepAngle: number;
  sweepDirection: number;
  assignedAlarmPanelId?: string;
  coneAngleDeg: number;
  coneRange: number;
  hearingRadius: number;
}

export interface CoinProjectile {
  id: string;
  startPos: Vec3;
  targetPos: Vec3;
  currentPos: Vec3;
  progress: number; // 0 to 1
  heightArc: number;
  phase: number; // 1 = initial arc, 2 = first bounce, 3 = second bounce/settle
  bounceCount: number;
  settled: boolean;
  forwardDir?: Vec2;
}

export interface InteractableInfo {
  type: 'breaker' | 'vent' | 'objective' | 'helipad';
  id: string;
  prompt: string;
  distance: number;
}

export interface GameStats {
  missionTime: number;
  detections: number;
  coinsUsed: number;
  breakersCut: number;
  stealthRating: 'S' | 'A' | 'B' | 'C' | 'COMPROMISED';
}

export interface DecorPropConfig {
  type: 'serverRack' | 'planter' | 'laserTripwire';
  x: number;
  z: number;
  rotationY?: number;
  x2?: number; // for laser tripwire endpoints
  z2?: number;
  color?: string;
}

export interface LevelConfig {
  id: string;
  name: string;
  codename: string;
  briefing: string;
  objectiveName: string;
  playerSpawn: Vec3;
  objectiveSpawn: Vec3;
  helipadCenter: Vec3;
  helipadRadius: number;
  rooms: RoomZone[];
  floorZones: FloorZone[];
  walls: WallSegment[];
  vents: VentLink[];
  breakers: Breaker[];
  alarmPanels: AlarmPanel[];
  navNodes: Record<string, NavNode>;
  guardsConfig: GuardConfig[];
  decorProps?: DecorPropConfig[];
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
  onGameEvent?: (event: HubGameEvent) => void;
  settings: GameMountSettings;
}

