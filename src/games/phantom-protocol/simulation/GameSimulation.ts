import {
  Vec2,
  Vec3,
  PlayerState,
  GuardSim,
  CoinProjectile,
  InteractableInfo,
  GameStats,
  RoomZone,
  Breaker,
  VentLink,
  AlarmPanel,
} from '../types/game';
import {
  playerTuning,
  soundTuning,
  visionTuning,
  guardTuning,
  missionTuning,
} from '../config/tuning';
import {
  ALL_LEVELS,
  LEVEL_1,
  PLAYER_SPAWN,
  OBJECTIVE_SPAWN,
  HELIPAD_CENTER,
  HELIPAD_RADIUS,
  ROOMS,
  BREAKERS,
  VENTS,
  ALARM_PANELS,
  GUARDS_CONFIG,
  NAV_NODES,
} from '../level/levelData';
import { CollisionSystem } from './CollisionSystem';
import { NavigationGraph } from './NavigationGraph';
import { SoundEventSystem } from './SoundEventSystem';
import { soundEngine } from '../audio/SoundEngine';
import { LevelConfig } from '../types/game';

export interface SimulationInput {
  moveX: number; // -1 to 1 (camera-relative or world)
  moveZ: number; // -1 to 1
  isRunning: boolean;
  interactRequested: boolean;
  throwCoinRequested: boolean;
  mouseWorldTarget: Vec3 | null;
}

export interface SimulationSnapshot {
  currentLevelIndex: number;
  totalLevels: number;
  levelConfig: LevelConfig;
  player: {
    position: Vec3;
    rotationY: number;
    state: PlayerState;
    isRunning: boolean;
    isMoving: boolean;
    surface: string;
    hasObjective: boolean;
    coinsRemaining: number;
    inVentProgress: number; // 0 to 1
    extractionProgress: number; // 0 to 1
  };
  guards: Array<{
    id: string;
    name: string;
    position: Vec3;
    rotationY: number;
    state: string;
    awareness: number;
    hasDrawnWeapon: boolean;
    coneAngleDeg: number;
    coneRange: number;
    flashlightSweepAngle: number;
  }>;
  coins: CoinProjectile[];
  rooms: RoomZone[];
  breakers: Breaker[];
  vents: VentLink[];
  alarmPanels: AlarmPanel[];
  activePrompt: InteractableInfo | null;
  globalAlarmMeter: number; // 0 to 100
  missionStatus: 'playing' | 'success' | 'failed';
  failureReason: string;
  stats: GameStats;
}

export class GameSimulation {
  public collision = new CollisionSystem();
  public navGraph = new NavigationGraph();
  public sounds = new SoundEventSystem();

  // Active Level
  public currentLevelIndex = 0;
  public currentLevel: LevelConfig = LEVEL_1;

  // Player state
  public playerPos: Vec3 = { ...PLAYER_SPAWN };
  public playerVel: Vec2 = { x: 0, z: 0 };
  public playerRotationY = 0;
  public playerState: PlayerState = 'idle';
  public hasObjective = false;
  public coinsRemaining = playerTuning.startingCoins;
  public ventTraversal: {
    active: boolean;
    from: Vec3;
    to: Vec3;
    elapsed: number;
    duration: number;
  } | null = null;
  public extractionElapsed = 0;
  private marbleFootstepTimer = 0;

  // Projectiles
  public coins: CoinProjectile[] = [];
  private nextCoinId = 1;

  // Guards
  public guards: GuardSim[] = [];

  // World objects
  public rooms: RoomZone[] = JSON.parse(JSON.stringify(ROOMS));
  public breakers: Breaker[] = JSON.parse(JSON.stringify(BREAKERS));
  public vents: VentLink[] = JSON.parse(JSON.stringify(VENTS));
  public alarmPanels: AlarmPanel[] = JSON.parse(JSON.stringify(ALARM_PANELS));

  // Mission
  public missionStatus: 'playing' | 'success' | 'failed' = 'playing';
  public failureReason = '';
  public missionTime = 0;
  public detectionsCount = 0;
  public coinsUsedCount = 0;
  public breakersCutCount = 0;
  private previousHighestAwareness = 0;

  // Interaction
  public currentPrompt: InteractableInfo | null = null;

  constructor(initialLevelIndex = 0) {
    this.loadLevel(initialLevelIndex);
  }

  public loadLevel(levelIndex: number) {
    this.currentLevelIndex = Math.max(0, Math.min(ALL_LEVELS.length - 1, levelIndex));
    this.currentLevel = ALL_LEVELS[this.currentLevelIndex];

    this.collision.setLevelData(this.currentLevel.walls, this.currentLevel.floorZones, this.currentLevel.rooms);
    this.navGraph.setNodes(this.currentLevel.navNodes);

    this.reset();
  }

  public nextLevel(): boolean {
    if (this.currentLevelIndex < ALL_LEVELS.length - 1) {
      this.loadLevel(this.currentLevelIndex + 1);
      return true;
    }
    return false;
  }

  public reset() {
    const lvl = this.currentLevel;
    this.playerPos = { ...lvl.playerSpawn };
    this.playerVel = { x: 0, z: 0 };
    this.playerRotationY = -Math.PI / 4;
    this.playerState = 'idle';
    this.hasObjective = false;
    this.coinsRemaining = playerTuning.startingCoins;
    this.ventTraversal = null;
    this.extractionElapsed = 0;
    this.marbleFootstepTimer = 0;
    this.coins = [];
    this.sounds.clear();

    this.rooms = JSON.parse(JSON.stringify(lvl.rooms));
    this.breakers = JSON.parse(JSON.stringify(lvl.breakers));
    this.vents = JSON.parse(JSON.stringify(lvl.vents));
    this.alarmPanels = JSON.parse(JSON.stringify(lvl.alarmPanels));

    this.missionStatus = 'playing';
    this.failureReason = '';
    this.missionTime = 0;
    this.detectionsCount = 0;
    this.coinsUsedCount = 0;
    this.breakersCutCount = 0;
    this.previousHighestAwareness = 0;
    soundEngine.stopLockdownSiren();
    soundEngine.updateTension(0);

    // Initialize guards for current level
    this.guards = lvl.guardsConfig.map((cfg) => {
      const firstNodeId = cfg.patrolRoute[0];
      const node = lvl.navNodes[firstNodeId];
      const startPos: Vec3 = node ? { x: node.position.x, y: 0, z: node.position.z } : { x: 0, y: 0, z: 0 };

      return {
        id: cfg.id,
        name: cfg.name,
        position: startPos,
        rotationY: 0,
        targetRotationY: 0,
        state: 'patrol',
        awareness: 0,
        speed: guardTuning.patrolSpeed,
        patrolRoute: [...cfg.patrolRoute],
        patrolIndex: 0,
        currentPath: [],
        pathTargetIndex: 0,
        investigationTarget: null,
        suspiciousTimer: 0,
        alarmActivationTimer: 0,
        hasDrawnWeapon: false,
        flashlightSweepAngle: 0,
        sweepDirection: 1,
        coneAngleDeg: cfg.coneAngleDeg,
        coneRange: cfg.coneRange,
        hearingRadius: cfg.hearingRadius,
      };
    });
  }

  public update(dt: number, input: SimulationInput) {
    if (this.missionStatus !== 'playing') return;

    this.missionTime += dt;
    this.sounds.update(dt);
    this.updateCoins(dt);

    // 1. Handle Vent Traversal
    if (this.ventTraversal && this.ventTraversal.active) {
      this.ventTraversal.elapsed += dt;
      const t = Math.min(1, this.ventTraversal.elapsed / this.ventTraversal.duration);
      this.playerPos.x = this.ventTraversal.from.x + (this.ventTraversal.to.x - this.ventTraversal.from.x) * t;
      this.playerPos.z = this.ventTraversal.from.z + (this.ventTraversal.to.z - this.ventTraversal.from.z) * t;
      this.playerState = 'inVent';

      if (t >= 1) {
        this.ventTraversal.active = false;
        this.ventTraversal = null;
        this.playerState = 'idle';
        soundEngine.playVentExit();
        this.sounds.emit(this.playerPos, soundTuning.ventRadius, 0.4, 0.4, 'ventExit');
      }
    } else {
      // 2. Normal Player Movement
      this.updatePlayerMovement(dt, input);
    }

    // 3. Update Guard AI & Perception
    this.updateGuards(dt);

    // 4. Update Interaction Proximity & Trigger Actions
    this.updateInteractions(input);

    // 5. Check Extraction Progress
    this.updateExtraction(dt);

    // 6. Global stats tracking
    const maxAwareness = Math.max(0, ...this.guards.map((g) => g.awareness));
    if (maxAwareness >= visionTuning.suspiciousThreshold && this.previousHighestAwareness < visionTuning.suspiciousThreshold) {
      this.detectionsCount++;
    }
    this.previousHighestAwareness = maxAwareness;
  }

  private updatePlayerMovement(dt: number, input: SimulationInput) {
    const isRunning = input.isRunning;
    const targetSpeed = isRunning ? playerTuning.runSpeed : playerTuning.walkSpeed;

    const inputLen = Math.hypot(input.moveX, input.moveZ);
    let desiredVelX = 0;
    let desiredVelZ = 0;

    if (inputLen > 0.05) {
      const normX = input.moveX / inputLen;
      const normZ = input.moveZ / inputLen;
      desiredVelX = normX * targetSpeed;
      desiredVelZ = normZ * targetSpeed;

      // Rotate player towards movement
      const targetAngle = Math.atan2(normX, normZ);
      this.playerRotationY = targetAngle;
    }

    // Accelerate/Decelerate
    const accelRate = inputLen > 0.05 ? playerTuning.acceleration : playerTuning.deceleration;
    this.playerVel.x += (desiredVelX - this.playerVel.x) * Math.min(1, accelRate * dt);
    this.playerVel.z += (desiredVelZ - this.playerVel.z) * Math.min(1, accelRate * dt);

    // Tentative new position
    const newPos2D: Vec2 = {
      x: this.playerPos.x + this.playerVel.x * dt,
      z: this.playerPos.z + this.playerVel.z * dt,
    };

    // Wall collision
    const resolved = this.collision.resolveCircleCollision(newPos2D, playerTuning.radius);
    this.playerPos.x = resolved.x;
    this.playerPos.z = resolved.z;

    // Movement state
    const currentSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    const surface = this.collision.getSurfaceAt(this.playerPos.x, this.playerPos.z);

    if (currentSpeed > 0.4) {
      this.playerState = isRunning ? 'running' : 'moving';
      this.marbleFootstepTimer += dt;

      // Sound step interval
      const stepInterval = isRunning ? 0.28 : 0.45;
      if (this.marbleFootstepTimer >= stepInterval) {
        this.marbleFootstepTimer = 0;
        soundEngine.playFootstep(surface, isRunning);

        // Running on marble creates sound ripples audible to guards!
        if (surface === 'marble' && isRunning) {
          this.sounds.emit(
            this.playerPos,
            soundTuning.marbleRunRadius,
            0.8,
            0.6,
            'footstepRun'
          );
        }
      }
    } else {
      this.playerState = 'idle';
      this.marbleFootstepTimer = 0;
    }

    // Coin throw request
    if (input.throwCoinRequested && this.coinsRemaining > 0) {
      this.throwCoin(input.mouseWorldTarget);
    }
  }

  public throwCoin(targetWorld: Vec3 | null) {
    if (this.coinsRemaining <= 0) return;

    let target: Vec3;
    if (targetWorld) {
      const dx = targetWorld.x - this.playerPos.x;
      const dz = targetWorld.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      const clampedDist = Math.min(playerTuning.coinThrowRange, dist);
      const angle = Math.atan2(dx, dz);
      target = {
        x: this.playerPos.x + Math.sin(angle) * clampedDist,
        y: 0.1,
        z: this.playerPos.z + Math.cos(angle) * clampedDist,
      };
    } else {
      // Forward throw
      target = {
        x: this.playerPos.x + Math.sin(this.playerRotationY) * 5.0,
        y: 0.1,
        z: this.playerPos.z + Math.cos(this.playerRotationY) * 5.0,
      };
    }

    // BUG-PP-08: Raycast against solid walls along throw trajectory
    const clamped = this.collision.clampTrajectoryToObstacle(
      this.playerPos.x,
      this.playerPos.z,
      target.x,
      target.z,
      0.4
    );
    target.x = clamped.x;
    target.z = clamped.z;

    this.coinsRemaining--;
    this.coinsUsedCount++;
    soundEngine.playCoinThrow();

    const forwardDx = target.x - this.playerPos.x;
    const forwardDz = target.z - this.playerPos.z;
    const throwDist = Math.hypot(forwardDx, forwardDz);
    const forwardDir = throwDist > 0.001
      ? { x: forwardDx / throwDist, z: forwardDz / throwDist }
      : { x: Math.sin(this.playerRotationY), z: Math.cos(this.playerRotationY) };

    this.coins.push({
      id: `coin_${this.nextCoinId++}`,
      startPos: { ...this.playerPos, y: 1.0 },
      targetPos: target,
      currentPos: { ...this.playerPos, y: 1.0 },
      progress: 0,
      heightArc: 2.2,
      phase: 1,
      bounceCount: 0,
      settled: false,
      forwardDir,
    });
  }

  private updateCoins(dt: number) {
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const coin = this.coins[i];

      if (coin.settled) {
        coin.progress += dt;
        if (coin.progress > 0.45) {
          this.coins.splice(i, 1);
        }
        continue;
      }

      // Phase 1 travel speed ~0.52s, Phase 2 bounce speed ~0.28s
      const speed = coin.phase === 1 ? 1.9 : 3.5;
      coin.progress += dt * speed;

      const t = Math.min(1, coin.progress);
      coin.currentPos.x = coin.startPos.x + (coin.targetPos.x - coin.startPos.x) * t;
      coin.currentPos.z = coin.startPos.z + (coin.targetPos.z - coin.startPos.z) * t;
      // Parabolic arc
      const arc = 4 * coin.heightArc * t * (1 - t);
      coin.currentPos.y = coin.startPos.y * (1 - t) + coin.targetPos.y * t + arc;

      if (t >= 1) {
        if (coin.phase === 1) {
          // Bounce 1: Primary resonant strike & loud sound wave
          soundEngine.playCoinStrike(0);
          this.sounds.emit(coin.targetPos, soundTuning.coinRadius, 0.9, 3.5, 'coin');

          coin.phase = 2;
          coin.bounceCount = 1;
          coin.progress = 0;
          coin.startPos = { ...coin.targetPos, y: 0.03 };
          coin.heightArc = 0.65; // e = 0.55 restitution from apex

          const fDir = coin.forwardDir || { x: 0, z: 0 };
          const bounceTargetX = coin.startPos.x + fDir.x * 1.0;
          const bounceTargetZ = coin.startPos.z + fDir.z * 1.0;
          const clampedBounce = this.collision.clampTrajectoryToObstacle(
            coin.startPos.x,
            coin.startPos.z,
            bounceTargetX,
            bounceTargetZ,
            0.2
          );
          coin.targetPos = { x: clampedBounce.x, y: 0.03, z: clampedBounce.z };
        } else if (coin.phase === 2) {
          // Bounce 2: Secondary softer chime & settling roll
          soundEngine.playCoinStrike(1);
          this.sounds.emit(coin.targetPos, soundTuning.coinRadius * 0.45, 0.5, 2.0, 'coin');

          coin.phase = 3;
          coin.bounceCount = 2;
          coin.settled = true;
          coin.progress = 0;
          coin.currentPos = { ...coin.targetPos, y: 0.03 };
        }
      }
    }
  }

  private updateGuards(dt: number) {
    for (const guard of this.guards) {
      // 1. Guard Perception: Check vision of player
      const canSeePlayer = this.checkGuardVision(guard);

      if (canSeePlayer) {
        // Calculate awareness gain
        const dist = Math.hypot(this.playerPos.x - guard.position.x, this.playerPos.z - guard.position.z);
        const distanceFactor = Math.max(0.4, Math.min(1.6, 2.0 - dist / 6.0));

        const room = this.collision.getRoomAt(this.playerPos.x, this.playerPos.z);
        const lightFactor = room && !room.lightsOn ? visionTuning.darkDetectionMultiplier : 1.0;
        const movementFactor = this.playerState === 'running' ? visionTuning.runDetectionMultiplier : 1.0;

        const gainRate = visionTuning.baseAwarenessGain * distanceFactor * lightFactor * movementFactor;
        guard.awareness = Math.min(100, guard.awareness + gainRate * dt);

        // Turn guard head/body towards player
        const dx = this.playerPos.x - guard.position.x;
        const dz = this.playerPos.z - guard.position.z;
        guard.targetRotationY = Math.atan2(dx, dz);
      } else {
        // Awareness decay
        guard.awareness = Math.max(0, guard.awareness - visionTuning.awarenessDecay * dt);
      }

      // Check Sound Events with wall occlusion (BUG-PP-07)
      const heardSounds = this.sounds.getSoundsNear(guard.position, guard.hearingRadius, this.collision);
      if (heardSounds.length > 0 && guard.state !== 'alert' && guard.state !== 'activatingAlarm') {
        // Focus on newest/loudest sound
        const sound = heardSounds[heardSounds.length - 1];
        if (guard.state === 'patrol') {
          soundEngine.playSuspiciousAlert();
          guard.state = 'suspicious';
        }
        guard.investigationTarget = { ...sound.position };
        guard.suspiciousTimer = guardTuning.suspiciousDuration;
        guard.currentPath = [];
        guard.pathTargetIndex = 0;

        const dx = sound.position.x - guard.position.x;
        const dz = sound.position.z - guard.position.z;
        guard.targetRotationY = Math.atan2(dx, dz);
      }

      // 2. State Transitions
      if (guard.awareness >= visionTuning.alertThreshold) {
        if (guard.state !== 'alert' && guard.state !== 'activatingAlarm') {
          guard.state = 'alert';
          guard.hasDrawnWeapon = true;
          soundEngine.playGuardAlert();
          soundEngine.startLockdownSiren();

          // Target nearest Alarm Panel
          let nearestPanel: AlarmPanel | null = null;
          let minPanelDist = Infinity;
          for (const panel of this.alarmPanels) {
            const d = Math.hypot(guard.position.x - panel.position.x, guard.position.z - panel.position.z);
            if (d < minPanelDist) {
              minPanelDist = d;
              nearestPanel = panel;
            }
          }
          if (nearestPanel) {
            guard.assignedAlarmPanelId = nearestPanel.id;
            guard.currentPath = this.navGraph.findWorldPath(
              { x: guard.position.x, z: guard.position.z },
              { x: nearestPanel.position.x, z: nearestPanel.position.z }
            );
            guard.pathTargetIndex = 0;
          }
        }
      } else if (guard.awareness >= visionTuning.suspiciousThreshold && guard.state === 'patrol') {
        guard.state = 'suspicious';
        guard.suspiciousTimer = guardTuning.suspiciousDuration;
        guard.investigationTarget = { ...this.playerPos };
        guard.currentPath = [];
        guard.pathTargetIndex = 0;
        soundEngine.playSuspiciousAlert();
      }

      // 3. State Machine Behavior
      switch (guard.state) {
        case 'patrol':
          this.updateGuardPatrol(guard, dt);
          break;
        case 'suspicious':
          this.updateGuardSuspicious(guard, dt);
          break;
        case 'alert':
          this.updateGuardAlert(guard, dt);
          break;
        case 'activatingAlarm':
          this.updateGuardActivatingAlarm(guard, dt);
          break;
      }

      // Smooth rotation interpolation & normalization (BUG-PP-09)
      let angleDiff = guard.targetRotationY - guard.rotationY;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      const turnSpeedRad = (guardTuning.headTurnSpeedDeg * Math.PI) / 180;
      guard.rotationY += Math.sign(angleDiff) * Math.min(Math.abs(angleDiff), turnSpeedRad * dt);
      guard.rotationY = Math.atan2(Math.sin(guard.rotationY), Math.cos(guard.rotationY));

      // Resolve guard circle collision against walls (BUG-PP-02)
      const resolved = this.collision.resolveCircleCollision(
        { x: guard.position.x, z: guard.position.z },
        0.35
      );
      guard.position.x = resolved.x;
      guard.position.z = resolved.z;

      // 4. Capture Check: If Alert guard touches player within captureRadius
      if (guard.state === 'alert' && this.playerState !== 'inVent') {
        const playerDist = Math.hypot(guard.position.x - this.playerPos.x, guard.position.z - this.playerPos.z);
        if (playerDist <= guardTuning.captureRadius) {
          this.triggerFailure('CAPTURED BY SECURITY OPERATIVE');
          return;
        }
      }
    }

    // Dynamic stealth tension audio scaling (60 - 140 BPM when awareness > 70%)
    const maxAwareness = Math.max(0, ...this.guards.map((g) => g.awareness));
    soundEngine.updateTension(maxAwareness);
  }

  private checkGuardVision(guard: GuardSim): boolean {
    if (this.playerState === 'inVent') return false; // Vents completely hide player!

    const dx = this.playerPos.x - guard.position.x;
    const dz = this.playerPos.z - guard.position.z;
    const dist = Math.hypot(dx, dz);

    // BUG-PP-10: Immediate contact detection short-circuit
    if (dist < 0.05) return true;

    // BUG-PP-11: Per-guard perception tuning
    const baseRange = guard.coneRange || visionTuning.coneRange;
    const coneAngle = guard.coneAngleDeg || visionTuning.coneAngleDeg;

    const room = this.collision.getRoomAt(guard.position.x, guard.position.z);
    const maxRange = room && !room.lightsOn ? baseRange * visionTuning.darkConeRangeMultiplier : baseRange;

    if (dist > maxRange) return false;

    // Angle check including flashlight sweep
    const effectiveAngle = guard.rotationY + (guard.state === 'patrol' ? guard.flashlightSweepAngle : 0);
    const dirX = Math.sin(effectiveAngle);
    const dirZ = Math.cos(effectiveAngle);

    const normDx = dx / dist;
    const normDz = dz / dist;
    const dot = normDx * dirX + normDz * dirZ;
    const halfConeCos = Math.cos(((coneAngle / 2) * Math.PI) / 180);

    if (dot < halfConeCos) return false;

    // Line of sight raycast against solid walls
    return this.collision.hasLineOfSight(guard.position.x, guard.position.z, this.playerPos.x, this.playerPos.z);
  }

  private updateGuardPatrol(guard: GuardSim, dt: number) {
    guard.speed = guardTuning.patrolSpeed;

    // Flashlight sweep
    const maxSweep = (guardTuning.sweepMaxAngleDeg * Math.PI) / 180;
    guard.flashlightSweepAngle += guard.sweepDirection * guardTuning.sweepSpeed * dt;
    if (Math.abs(guard.flashlightSweepAngle) >= maxSweep) {
      guard.flashlightSweepAngle = Math.sign(guard.flashlightSweepAngle) * maxSweep;
      guard.sweepDirection *= -1;
    }

    // Navigate patrol route (BUG-PP-01: query active level's navNodes)
    if (guard.patrolRoute.length === 0) return;

    const targetNodeId = guard.patrolRoute[guard.patrolIndex];
    const node = this.currentLevel.navNodes[targetNodeId] || this.navGraph.getNode(targetNodeId);
    if (!node) return;

    const dx = node.position.x - guard.position.x;
    const dz = node.position.z - guard.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.4) {
      // Arrived at waypoint, advance to next
      guard.patrolIndex = (guard.patrolIndex + 1) % guard.patrolRoute.length;
    } else {
      const dirX = dx / dist;
      const dirZ = dz / dist;
      guard.position.x += dirX * guard.speed * dt;
      guard.position.z += dirZ * guard.speed * dt;
      guard.targetRotationY = Math.atan2(dirX, dirZ);
    }
  }

  private updateGuardSuspicious(guard: GuardSim, dt: number) {
    guard.speed = guardTuning.suspiciousSpeed;
    guard.flashlightSweepAngle = 0;
    guard.suspiciousTimer -= dt;

    if (guard.investigationTarget) {
      const target = guard.investigationTarget;
      const hasLos = this.collision.hasLineOfSight(guard.position.x, guard.position.z, target.x, target.z);

      if (!hasLos) {
        // BUG-PP-02: Obstructed by solid wall - route along navigation graph!
        if (guard.currentPath.length === 0 || guard.pathTargetIndex >= guard.currentPath.length) {
          guard.currentPath = this.navGraph.findWorldPath(
            { x: guard.position.x, z: guard.position.z },
            { x: target.x, z: target.z }
          );
          guard.pathTargetIndex = 0;
        }

        if (guard.currentPath.length > 0 && guard.pathTargetIndex < guard.currentPath.length) {
          const waypoint = guard.currentPath[guard.pathTargetIndex];
          const wdx = waypoint.x - guard.position.x;
          const wdz = waypoint.z - guard.position.z;
          const wdist = Math.hypot(wdx, wdz);
          if (wdist < 0.45) {
            guard.pathTargetIndex++;
          } else {
            const dirX = wdx / wdist;
            const dirZ = wdz / wdist;
            guard.position.x += dirX * guard.speed * dt;
            guard.position.z += dirZ * guard.speed * dt;
            guard.targetRotationY = Math.atan2(dirX, dirZ);
          }
        }
      } else {
        // Direct line of sight: move straight towards sound target
        guard.currentPath = [];
        guard.pathTargetIndex = 0;

        const dx = target.x - guard.position.x;
        const dz = target.z - guard.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.6) {
          const dirX = dx / dist;
          const dirZ = dz / dist;
          guard.position.x += dirX * guard.speed * dt;
          guard.position.z += dirZ * guard.speed * dt;
          guard.targetRotationY = Math.atan2(dirX, dirZ);
        } else {
          // Reached target, look around
          guard.targetRotationY += Math.sin(this.missionTime * 3) * 0.05;
        }
      }
    }

    if (guard.suspiciousTimer <= 0 && guard.awareness < visionTuning.suspiciousThreshold) {
      guard.state = 'patrol';
      guard.investigationTarget = null;
      guard.currentPath = [];
      guard.pathTargetIndex = 0;
    }
  }

  private updateGuardAlert(guard: GuardSim, dt: number) {
    guard.speed = guardTuning.alertSpeed;
    guard.flashlightSweepAngle = 0;

    // Head directly to assigned alarm panel
    const panel = this.alarmPanels.find((p) => p.id === guard.assignedAlarmPanelId);
    if (!panel) return;

    const dx = panel.position.x - guard.position.x;
    const dz = panel.position.z - guard.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 1.1) {
      // Arrived at alarm panel! Begin panel activation
      guard.state = 'activatingAlarm';
      guard.alarmActivationTimer = missionTuning.alarmPanelActivationTime;
      soundEngine.playAlarmPanelTrigger();
    } else {
      // Follow path to panel
      if (guard.currentPath.length > 0 && guard.pathTargetIndex < guard.currentPath.length) {
        const target = guard.currentPath[guard.pathTargetIndex];
        const stepDx = target.x - guard.position.x;
        const stepDz = target.z - guard.position.z;
        const stepDist = Math.hypot(stepDx, stepDz);

        if (stepDist < 0.4) {
          guard.pathTargetIndex++;
        } else {
          const dirX = stepDx / stepDist;
          const dirZ = stepDz / stepDist;
          guard.position.x += dirX * guard.speed * dt;
          guard.position.z += dirZ * guard.speed * dt;
          guard.targetRotationY = Math.atan2(dirX, dirZ);
        }
      } else {
        // Fallback direct movement
        const dirX = dx / dist;
        const dirZ = dz / dist;
        guard.position.x += dirX * guard.speed * dt;
        guard.position.z += dirZ * guard.speed * dt;
        guard.targetRotationY = Math.atan2(dirX, dirZ);
      }
    }
  }

  private updateGuardActivatingAlarm(guard: GuardSim, dt: number) {
    guard.alarmActivationTimer -= dt;
    const panel = this.alarmPanels.find((p) => p.id === guard.assignedAlarmPanelId);
    if (panel) {
      panel.activationProgress = Math.min(
        1,
        1 - guard.alarmActivationTimer / missionTuning.alarmPanelActivationTime
      );
    }

    if (guard.alarmActivationTimer <= 0) {
      if (panel) panel.activated = true;
      this.triggerFailure('ALARM ACTIVATED BY GUARD AT SECURITY TERMINAL');
    }
  }

  private updateInteractions(input: SimulationInput) {
    if (this.playerState === 'inVent') {
      this.currentPrompt = null;
      return;
    }

    let nearest: InteractableInfo | null = null;
    let minDistance = playerTuning.interactRange;

    // Check Breakers
    for (const breaker of this.breakers) {
      if (!breaker.used) {
        const d = Math.hypot(this.playerPos.x - breaker.position.x, this.playerPos.z - breaker.position.z);
        if (d < minDistance) {
          minDistance = d;
          nearest = {
            type: 'breaker',
            id: breaker.id,
            prompt: `[E] CUT POWER (${breaker.name})`,
            distance: d,
          };
        }
      }
    }

    // Check Vents
    for (const vent of this.vents) {
      const dEnter = Math.hypot(this.playerPos.x - vent.enterPosition.x, this.playerPos.z - vent.enterPosition.z);
      const dExit = Math.hypot(this.playerPos.x - vent.exitPosition.x, this.playerPos.z - vent.exitPosition.z);

      if (dEnter < minDistance) {
        minDistance = dEnter;
        nearest = {
          type: 'vent',
          id: vent.id,
          prompt: `[E] ENTER VENT SHAFT (${vent.name})`,
          distance: dEnter,
        };
      } else if (dExit < minDistance) {
        minDistance = dExit;
        nearest = {
          type: 'vent',
          id: vent.id,
          prompt: `[E] ENTER VENT SHAFT (${vent.name})`,
          distance: dExit,
        };
      }
    }

    // Check Objective (Data Core / Classified Asset)
    if (!this.hasObjective) {
      const dObj = Math.hypot(
        this.playerPos.x - this.currentLevel.objectiveSpawn.x,
        this.playerPos.z - this.currentLevel.objectiveSpawn.z
      );
      if (dObj < minDistance) {
        minDistance = dObj;
        nearest = {
          type: 'objective',
          id: 'data_core',
          prompt: `[E] STEAL ${this.currentLevel.objectiveName.toUpperCase()}`,
          distance: dObj,
        };
      }
    }

    // Check Helipad / Extraction
    const dHeli = Math.hypot(
      this.playerPos.x - this.currentLevel.helipadCenter.x,
      this.playerPos.z - this.currentLevel.helipadCenter.z
    );
    if (dHeli < this.currentLevel.helipadRadius) {
      if (this.hasObjective) {
        nearest = {
          type: 'helipad',
          id: 'helipad',
          prompt: 'HOLD POSITION: EXTRACTING...',
          distance: dHeli,
        };
      } else {
        nearest = {
          type: 'helipad',
          id: 'helipad',
          prompt: `EXTRACTION LOCKED: ${this.currentLevel.objectiveName.toUpperCase()} REQUIRED`,
          distance: dHeli,
        };
      }
    }

    this.currentPrompt = nearest;

    // Handle user action key `E`
    if (input.interactRequested && nearest) {
      if (nearest.type === 'breaker') {
        const breaker = this.breakers.find((b) => b.id === nearest?.id);
        if (breaker && !breaker.used) {
          breaker.used = true;
          this.breakersCutCount++;
          soundEngine.playBreakerToggle();
          this.sounds.emit(breaker.position, soundTuning.breakerRadius, 0.7, 1.2, 'breaker');

          // Dim linked rooms
          this.rooms.forEach((r) => {
            if (r.breakerId === breaker.id) {
              r.lightsOn = false;
            }
          });
        }
      } else if (nearest.type === 'vent') {
        const vent = this.vents.find((v) => v.id === nearest?.id);
        if (vent) {
          const dEnter = Math.hypot(this.playerPos.x - vent.enterPosition.x, this.playerPos.z - vent.enterPosition.z);
          const from = dEnter < 1.6 ? vent.enterPosition : vent.exitPosition;
          const to = dEnter < 1.6 ? vent.exitPosition : vent.enterPosition;

          soundEngine.playVentEnter();
          this.sounds.emit(from, soundTuning.ventRadius, 0.4, 0.4, 'ventEnter');

          this.ventTraversal = {
            active: true,
            from: { ...from },
            to: { ...to },
            elapsed: 0,
            duration: missionTuning.ventEnterTime + missionTuning.ventExitTime,
          };
          this.playerState = 'inVent';
        }
      } else if (nearest.type === 'objective') {
        this.hasObjective = true;
        soundEngine.playObjectivePickup();
        this.sounds.emit(this.currentLevel.objectiveSpawn, soundTuning.objectiveRadius, 0.5, 0.8, 'objective');
      }
    }
  }

  private updateExtraction(dt: number) {
    const dHeli = Math.hypot(
      this.playerPos.x - this.currentLevel.helipadCenter.x,
      this.playerPos.z - this.currentLevel.helipadCenter.z
    );
    if (dHeli < this.currentLevel.helipadRadius && this.hasObjective && this.playerState !== 'inVent') {
      this.extractionElapsed += dt;
      soundEngine.playExtractionTick(this.extractionElapsed / missionTuning.extractionTime);

      if (this.extractionElapsed >= missionTuning.extractionTime) {
        this.missionStatus = 'success';
        this.playerState = 'success';
        soundEngine.stopLockdownSiren();
        soundEngine.updateTension(0);
        soundEngine.playVictory();
      }
    } else {
      this.extractionElapsed = Math.max(0, this.extractionElapsed - dt * 2);
    }
  }

  public triggerFailure(reason: string) {
    if (this.missionStatus !== 'playing') return;
    this.missionStatus = 'failed';
    this.playerState = 'failed';
    this.failureReason = reason;
    soundEngine.stopLockdownSiren();
    soundEngine.updateTension(0);
    soundEngine.playFailure();
  }

  public failMission(reason: string) {
    this.triggerFailure(reason);
  }

  public get stats(): GameStats {
    return this.getSnapshot().stats;
  }

  public getSnapshot(): SimulationSnapshot {
    const maxAwareness = Math.max(0, ...this.guards.map((g) => g.awareness));

    // BUG-PP-14: Return 'COMPROMISED' on mission failure
    let rating: GameStats['stealthRating'] = 'S';
    if (this.missionStatus === 'failed') rating = 'COMPROMISED';
    else if (this.detectionsCount > 3 || maxAwareness > 80) rating = 'C';
    else if (this.detectionsCount > 1 || maxAwareness > 50) rating = 'B';
    else if (this.detectionsCount > 0) rating = 'A';

    return {
      currentLevelIndex: this.currentLevelIndex,
      totalLevels: ALL_LEVELS.length,
      levelConfig: this.currentLevel,
      player: {
        position: { ...this.playerPos },
        rotationY: this.playerRotationY,
        state: this.playerState,
        isRunning: this.playerState === 'running',
        isMoving: this.playerState === 'moving' || this.playerState === 'running',
        surface: this.collision.getSurfaceAt(this.playerPos.x, this.playerPos.z),
        hasObjective: this.hasObjective,
        coinsRemaining: this.coinsRemaining,
        inVentProgress: this.ventTraversal ? this.ventTraversal.elapsed / this.ventTraversal.duration : 0,
        extractionProgress: this.extractionElapsed / missionTuning.extractionTime,
      },
      guards: this.guards.map((g) => ({
        id: g.id,
        name: g.name,
        position: { ...g.position },
        rotationY: g.rotationY,
        state: g.state,
        awareness: g.awareness,
        hasDrawnWeapon: g.hasDrawnWeapon,
        coneAngleDeg: g.coneAngleDeg,
        coneRange: g.coneRange,
        flashlightSweepAngle: g.flashlightSweepAngle,
      })),
      coins: this.coins.map((c) => ({ ...c, currentPos: { ...c.currentPos } })),
      rooms: this.rooms,
      breakers: this.breakers,
      vents: this.vents,
      alarmPanels: this.alarmPanels,
      activePrompt: this.currentPrompt,
      globalAlarmMeter: maxAwareness,
      missionStatus: this.missionStatus,
      failureReason: this.failureReason,
      stats: {
        missionTime: this.missionTime,
        detections: this.detectionsCount,
        coinsUsed: this.coinsUsedCount,
        breakersCut: this.breakersCutCount,
        stealthRating: rating,
      },
    };
  }
}
