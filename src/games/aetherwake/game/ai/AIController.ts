import { AICaptainConfig, CloudVolume, IslandCollider, ProjectileRuntime, Vec3 } from '../../types/game';
import { Ship } from '../simulation/Ship';
import { LineOfSightSystem } from '../simulation/LineOfSight';
import { ProjectileSystem } from '../simulation/Projectile';
import { audioSystem } from '../simulation/AudioSystem';
import {
  clamp,
  degToRad,
  estimateLeadPoint,
  getRelativeBearingDeg,
  isBearingInArc,
  normalizeDeg180,
  radToDeg,
  v3Add,
  v3Dist,
  v3Normalize,
  v3Scale,
  v3Sub,
} from '../../utils/math';
import { AI_TUNING, WEAPON_DEFAULTS } from '../../config/tuning';

export type AIState =
  | 'Search'
  | 'Approach'
  | 'BroadsideDuel'
  | 'Flank'
  | 'KeepDistance'
  | 'RamAttack'
  | 'Evade'
  | 'Regroup';

export class AIController {
  public ship: Ship;
  public captain: AICaptainConfig;

  // Blackboard
  public currentState: AIState = 'Approach';
  public targetVisible = false;
  public lastKnownTargetPos: Vec3 | null = null;
  public lastKnownTargetVel: Vec3 | null = null;
  public timeSinceLastSeen = 0;
  public stuckTimer = 0;
  public isReversingFromStuck = false;
  public reverseTimer = 0;

  // Orbit angle for duelist
  public orbitAngle = 0;

  // Reaction timer to avoid instantaneous changes
  public reactionTimer = 0;

  constructor(ship: Ship, captain: AICaptainConfig) {
    this.ship = ship;
    this.captain = captain;
  }

  /**
   * Run AI perception, decision making, steering, and weapon fire
   */
  public update(
    target: Ship,
    colliders: IslandCollider[],
    clouds: CloudVolume[],
    dt: number,
    onFireProjectile: (projs: ProjectileRuntime[]) => void
  ) {
    if (!this.ship.alive || !target.alive) return;

    // 1. Perception
    this.updatePerception(target, colliders, clouds, dt);

    // 2. Anti-stuck watchdog
    this.updateStuckWatchdog(dt);

    // 3. State Machine & Goal Point
    const goal = this.evaluateStateMachine(target, colliders, dt);

    // 4. Steering and Throttle toward Goal
    const controls = this.calculateSteering(goal, colliders, dt);

    // 5. Apply Movement to AI Ship
    this.ship.updateMovement(controls, dt);

    // 6. Weapon Firing Evaluation
    this.evaluateWeapons(target, onFireProjectile);
  }

  private updatePerception(
    target: Ship,
    colliders: IslandCollider[],
    clouds: CloudVolume[],
    dt: number
  ) {
    const dist = v3Dist(this.ship.position, target.position);
    const targetInCloud = LineOfSightSystem.isPositionInCloud(target.position, clouds);
    const selfInCloud = LineOfSightSystem.isPositionInCloud(this.ship.position, clouds);

    let maxDetectionRange = AI_TUNING.clearSightRange;
    if (targetInCloud) maxDetectionRange *= AI_TUNING.cloudDetectionMultiplier;
    if (selfInCloud) maxDetectionRange *= 0.75;

    const hasLOS = dist <= maxDetectionRange && LineOfSightSystem.hasLineOfSight(this.ship.position, target.position, colliders);

    if (hasLOS) {
      this.targetVisible = true;
      this.lastKnownTargetPos = { ...target.position };
      this.lastKnownTargetVel = { ...target.velocity };
      this.timeSinceLastSeen = 0;
    } else {
      this.targetVisible = false;
      this.timeSinceLastSeen += dt;
      if (this.timeSinceLastSeen > AI_TUNING.memoryDuration) {
        this.lastKnownTargetPos = null;
        this.lastKnownTargetVel = null;
      }
    }
  }

  private updateStuckWatchdog(dt: number) {
    if (this.isReversingFromStuck) {
      this.reverseTimer -= dt;
      if (this.reverseTimer <= 0) {
        this.isReversingFromStuck = false;
        this.stuckTimer = 0;
      }
      return;
    }

    const speed = this.ship.getSpeed();
    if (Math.abs(this.ship.throttle) > 0.4 && speed < 1.8) {
      this.stuckTimer += dt;
      if (this.stuckTimer > AI_TUNING.stuckTimeout) {
        this.isReversingFromStuck = true;
        this.reverseTimer = 1.4;
      }
    } else {
      this.stuckTimer = Math.max(0, this.stuckTimer - dt);
    }
  }

  private evaluateStateMachine(target: Ship, colliders: IslandCollider[], dt: number): { pos: Vec3; desiredSpeed: number } {
    const dist = v3Dist(this.ship.position, target.position);
    const hullRatio = this.ship.hull / this.ship.maxHull;

    // Check low health evasion
    if (hullRatio < 0.28 && this.captain.caution > 0.6) {
      this.currentState = 'Evade';
    } else if (!this.targetVisible && this.lastKnownTargetPos) {
      this.currentState = 'Search';
    } else if (this.captain.doctrine === 'duelist') {
      if (dist < 75) {
        this.currentState = 'KeepDistance';
      } else if (dist > 185) {
        this.currentState = 'Approach';
      } else {
        this.currentState = 'BroadsideDuel';
      }
    } else {
      // Boarder doctrine
      if (target.isTethered || (this.captain.prefersRam && dist < 50)) {
        this.currentState = 'RamAttack';
      } else if (dist > 85) {
        this.currentState = 'Approach';
      } else {
        this.currentState = 'Flank';
      }
    }

    // Determine goal position based on current state
    let goalPos: Vec3;
    let desiredSpeed = this.ship.config.maxSpeed;

    switch (this.currentState) {
      case 'Evade': {
        // Run away from target, seek behind central or nearby islands
        const awayDir = v3Normalize(v3Sub(this.ship.position, target.position));
        goalPos = v3Add(this.ship.position, v3Scale(awayDir, 100));
        goalPos.y = clamp(this.ship.position.y + 15, 20, 110);
        desiredSpeed = this.ship.config.maxSpeed;
        break;
      }

      case 'Search': {
        goalPos = this.lastKnownTargetPos || { x: 0, y: 40, z: 0 };
        desiredSpeed = this.ship.config.maxSpeed * 0.8;
        break;
      }

      case 'KeepDistance': {
        // Back off to re-establish standoff range
        const awayDir = v3Normalize(v3Sub(this.ship.position, target.position));
        goalPos = v3Add(this.ship.position, v3Scale(awayDir, 80));
        goalPos.y = 55;
        desiredSpeed = this.ship.config.maxSpeed;
        break;
      }

      case 'BroadsideDuel': {
        // Orbit around the player at ~145m, scaled by delta time (frame-rate independent)
        this.orbitAngle += 0.48 * dt;
        const orbitRadius = this.captain.preferredRange;
        goalPos = {
          x: target.position.x + Math.sin(this.orbitAngle) * orbitRadius,
          y: clamp(target.position.y + 10, 30, 95),
          z: target.position.z + Math.cos(this.orbitAngle) * orbitRadius,
        };
        desiredSpeed = this.ship.config.maxSpeed * 0.85;
        break;
      }

      case 'RamAttack': {
        // Direct intercept lead course right into player hull!
        const lead = estimateLeadPoint(
          target.position,
          target.velocity,
          this.ship.position,
          this.ship.config.maxSpeed
        );
        goalPos = lead;
        desiredSpeed = this.ship.config.maxSpeed;
        break;
      }

      case 'Flank': {
        // Close to flank angle of player (behind or side)
        const targetSide = target.getStarboardVector();
        const sideOffset = v3Scale(targetSide, 30);
        goalPos = v3Add(target.position, sideOffset);
        goalPos.y = clamp(target.position.y - 4, 15, 80);
        desiredSpeed = this.ship.config.maxSpeed * 0.95;
        break;
      }

      case 'Approach':
      default: {
        goalPos = { ...target.position };
        goalPos.y = this.captain.doctrine === 'duelist' ? 60 : 35; // Boarder stays low in canyons
        desiredSpeed = this.ship.config.maxSpeed;
        break;
      }
    }

    return { pos: goalPos, desiredSpeed };
  }

  private calculateSteering(
    goal: { pos: Vec3; desiredSpeed: number },
    colliders: IslandCollider[],
    dt: number
  ) {
    if (this.isReversingFromStuck) {
      return {
        throttleUp: false,
        throttleDown: true,
        turnLeft: false,
        turnRight: true,
        ascend: false,
        descend: false,
      };
    }

    // 1. Terrain avoidance vector
    const avoidance = this.computeTerrainAvoidance(colliders);

    // 2. Desired direction
    let toGoal = v3Sub(goal.pos, this.ship.position);
    let dir = v3Normalize(toGoal);

    // Blend avoidance strongly
    if (avoidance.weight > 0) {
      dir = v3Normalize(v3Add(dir, v3Scale(avoidance.dir, avoidance.weight * 2.2)));
    }

    // 3. Compute target yaw
    // In our coordinate system: forward vector is (-sin(yaw), 0, -cos(yaw))
    const targetYaw = Math.atan2(-dir.x, -dir.z);
    let yawDiff = normalizeDeg180(radToDeg(targetYaw - this.ship.yaw));

    // Turn controls
    const turnThreshold = 4.0;
    const turnLeft = yawDiff > turnThreshold;
    const turnRight = yawDiff < -turnThreshold;

    // 4. Throttle controls
    const currentSpeed = this.ship.getSpeed();
    const isApproachingTightTurn = Math.abs(yawDiff) > 60 && currentSpeed > 10;
    const throttleUp = !isApproachingTightTurn && currentSpeed < goal.desiredSpeed;
    const throttleDown = isApproachingTightTurn || currentSpeed > goal.desiredSpeed + 2;

    // 5. Altitude controls
    const altDiff = goal.pos.y - this.ship.position.y;
    const ascend = altDiff > 2.5;
    const descend = altDiff < -2.5;

    return {
      throttleUp,
      throttleDown,
      turnLeft,
      turnRight,
      ascend,
      descend,
    };
  }

  private computeTerrainAvoidance(colliders: IslandCollider[]): { dir: Vec3; weight: number } {
    const fwd = this.ship.getForwardVector();
    const probeDist = AI_TUNING.avoidanceProbeDistance;

    let strongestAvoidDir: Vec3 = { x: 0, y: 0, z: 0 };
    let maxWeight = 0;

    for (const col of colliders) {
      if (col.type === 'cylinder') {
        const toColX = col.center.x - this.ship.position.x;
        const toColZ = col.center.z - this.ship.position.z;
        const distXZ = Math.sqrt(toColX * toColX + toColZ * toColZ);
        const buffer = col.radius + AI_TUNING.avoidanceProbeRadius + 10;

        if (distXZ < probeDist + buffer) {
          // Check if obstacle is ahead of ship
          const dot = fwd.x * toColX + fwd.z * toColZ;
          if (dot > 0) {
            // Push away normal
            const awayX = -toColX / (distXZ || 1);
            const awayZ = -toColZ / (distXZ || 1);
            const weight = clamp((probeDist + buffer - distXZ) / probeDist, 0, 1);

            if (weight > maxWeight) {
              maxWeight = weight;
              strongestAvoidDir = { x: awayX, y: 0, z: awayZ };
            }
          }
        }
      }
    }

    return { dir: strongestAvoidDir, weight: maxWeight };
  }

  private evaluateWeapons(target: Ship, onFireProjectile: (projs: ProjectileRuntime[]) => void) {
    if (!this.targetVisible) return;

    const dist = v3Dist(this.ship.position, target.position);
    const bearing = getRelativeBearingDeg(this.ship.position, this.ship.yaw, target.position);

    // 1. Port Broadside (205° to 335°)
    const portWeapon = this.ship.weapons.find((w) => w.config.side === 'port');
    if (portWeapon && portWeapon.ready && dist <= portWeapon.config.range) {
      if (isBearingInArc(bearing, portWeapon.config.arcStartDeg, portWeapon.config.arcEndDeg)) {
        const projs = ProjectileSystem.spawnBroadsideVolley(this.ship, 'port', {
          projectileSpeed: portWeapon.config.projectileSpeed,
          damage: portWeapon.config.damage,
          spreadDeg: portWeapon.config.spreadDeg,
          shotsCount: portWeapon.config.shotsCount,
          color: '#ef4444',
        });
        this.ship.applyRecoil('port', 3.0);
        portWeapon.cooldownRemaining = portWeapon.config.reloadTime;
        portWeapon.ready = false;
        audioSystem.playCannonFire(false);
        onFireProjectile(projs);
      }
    }

    // 2. Starboard Broadside (25° to 155°)
    const stbdWeapon = this.ship.weapons.find((w) => w.config.side === 'starboard');
    if (stbdWeapon && stbdWeapon.ready && dist <= stbdWeapon.config.range) {
      if (isBearingInArc(bearing, stbdWeapon.config.arcStartDeg, stbdWeapon.config.arcEndDeg)) {
        const projs = ProjectileSystem.spawnBroadsideVolley(this.ship, 'starboard', {
          projectileSpeed: stbdWeapon.config.projectileSpeed,
          damage: stbdWeapon.config.damage,
          spreadDeg: stbdWeapon.config.spreadDeg,
          shotsCount: stbdWeapon.config.shotsCount,
          color: '#ef4444',
        });
        this.ship.applyRecoil('starboard', 3.0);
        stbdWeapon.cooldownRemaining = stbdWeapon.config.reloadTime;
        stbdWeapon.ready = false;
        audioSystem.playCannonFire(false);
        onFireProjectile(projs);
      }
    }

    // 3. Harpoon for Boarder (-20° to 20°)
    const harpoon = this.ship.weapons.find((w) => w.config.type === 'harpoon');
    if (harpoon && harpoon.ready && this.captain.usesHarpoon && dist <= harpoon.config.range) {
      if (isBearingInArc(bearing, harpoon.config.arcStartDeg, harpoon.config.arcEndDeg)) {
        const proj = ProjectileSystem.spawnHarpoon(this.ship, {
          projectileSpeed: harpoon.config.projectileSpeed,
          damage: harpoon.config.damage,
          targetAltitude: target.position.y,
        });
        harpoon.cooldownRemaining = harpoon.config.reloadTime;
        harpoon.ready = false;
        audioSystem.playHarpoonFire();
        onFireProjectile([proj]);
      }
    }
  }
}
