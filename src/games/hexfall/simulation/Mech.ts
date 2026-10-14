import { AbilityId, AbilityRuntime, AxialCoord, MechRuntime, MechState, Vec3 } from '../types/game';
import { ARENA_TUNING, CHARGE_TUNING, MECH_TUNING, SHIELD_TUNING, STOMP_TUNING } from '../config/tuning';
import { TileGrid } from './TileGrid';

export class Mech {
  public data: MechRuntime;
  public fallGraceTimer = 0;
  public wasSupported = true;
  public knockbackVelocity: Vec3 = { x: 0, y: 0, z: 0 };
  public lastPushedBy: string | null = null;
  public lastPushedTime = 0;
  public stompPendingDischarge = false;

  constructor(id: string, name: string, isPlayer: boolean, position: Vec3, color: string) {
    this.data = {
      id,
      name,
      isPlayer,
      state: 'active',
      stateTimer: 0,
      position: { ...position },
      velocity: { x: 0, y: 0, z: 0 },
      facing: isPlayer ? 0 : Math.PI,
      targetFacing: isPlayer ? 0 : Math.PI,
      color,
      abilities: {
        charge: Mech.createAbility('charge', CHARGE_TUNING.cooldown),
        shield: Mech.createAbility('shield', SHIELD_TUNING.cooldownAfterWhiff),
        stomp: Mech.createAbility('stomp', STOMP_TUNING.cooldown),
      },
      supported: true,
      eliminated: false,
      kills: 0,
      parries: 0,
      stomps: 0,
      currentTile: null,
    };
  }

  private static createAbility(id: AbilityId, cd: number): AbilityRuntime {
    return {
      id,
      cooldownRemaining: 0,
      cooldownMax: cd,
      activeTime: 0,
      isActive: false,
      windupRemaining: 0,
    };
  }

  public reset(position: Vec3, facing = 0) {
    this.data.state = 'active';
    this.data.stateTimer = 0;
    this.data.position = { ...position };
    this.data.velocity = { x: 0, y: 0, z: 0 };
    this.knockbackVelocity = { x: 0, y: 0, z: 0 };
    this.data.facing = facing;
    this.data.targetFacing = facing;
    this.data.supported = true;
    this.data.eliminated = false;
    this.fallGraceTimer = 0;
    this.wasSupported = true;
    this.data.currentTile = null;
    this.lastPushedBy = null;
    this.lastPushedTime = 0;
    this.stompPendingDischarge = false;

    for (const ab of Object.values(this.data.abilities)) {
      ab.cooldownRemaining = 0;
      ab.isActive = false;
      ab.windupRemaining = 0;
      ab.activeTime = 0;
    }
  }

  public updateCooldowns(dt: number) {
    for (const ab of Object.values(this.data.abilities)) {
      if (ab.cooldownRemaining > 0) {
        ab.cooldownRemaining = Math.max(0, ab.cooldownRemaining - dt);
      }
    }
  }

  public triggerCharge(desiredDir?: { x: number; z: number }): boolean {
    const ab = this.data.abilities.charge;
    if (this.data.state !== 'active' || ab.cooldownRemaining > 0 || ab.isActive) {
      return false;
    }

    let dirX = Math.sin(this.data.facing);
    let dirZ = Math.cos(this.data.facing);

    if (desiredDir && (desiredDir.x !== 0 || desiredDir.z !== 0)) {
      const len = Math.hypot(desiredDir.x, desiredDir.z);
      dirX = desiredDir.x / len;
      dirZ = desiredDir.z / len;
      this.data.facing = Math.atan2(dirX, dirZ);
    }

    this.data.chargeDirection = { x: dirX, z: dirZ };
    this.data.state = 'charging';
    this.data.stateTimer = 0;
    ab.isActive = true;
    ab.windupRemaining = CHARGE_TUNING.windupTime;
    ab.activeTime = CHARGE_TUNING.dashDuration;
    ab.cooldownRemaining = CHARGE_TUNING.cooldown;
    return true;
  }

  public triggerShield(): boolean {
    const ab = this.data.abilities.shield;
    if (this.data.state !== 'active' || ab.cooldownRemaining > 0 || ab.isActive) {
      return false;
    }

    this.data.state = 'shielding';
    this.data.stateTimer = 0;
    ab.isActive = true;
    ab.windupRemaining = SHIELD_TUNING.activateTime;
    ab.activeTime = SHIELD_TUNING.activeWindow;
    ab.cooldownRemaining = SHIELD_TUNING.cooldownAfterWhiff;
    return true;
  }

  public triggerStomp(): boolean {
    const ab = this.data.abilities.stomp;
    if (this.data.state !== 'active' || ab.cooldownRemaining > 0 || ab.isActive) {
      return false;
    }

    this.data.state = 'stomping';
    this.data.stateTimer = 0;
    ab.isActive = true;
    ab.windupRemaining = STOMP_TUNING.windupTime;
    ab.activeTime = STOMP_TUNING.selfPauseTime;
    ab.cooldownRemaining = STOMP_TUNING.cooldown;
    this.stompPendingDischarge = false;
    return true;
  }

  public applyKnockback(
    impulseX: number,
    impulseZ: number,
    isReflected = false,
    pusherId?: string,
    currentTime = 0
  ) {
    if (this.data.state === 'falling' || this.data.eliminated) return;

    // Decoupled knockback vector: never overwritten by motor steering
    this.knockbackVelocity.x += impulseX;
    this.knockbackVelocity.z += impulseZ;

    if (pusherId) {
      this.lastPushedBy = pusherId;
      this.lastPushedTime = currentTime;
    }

    if (isReflected) {
      this.data.state = 'staggered';
      this.data.stateTimer = 0.45;
      // Cancel active charge if charging
      const ch = this.data.abilities.charge;
      ch.isActive = false;
      ch.windupRemaining = 0;
      ch.activeTime = 0;
    }
  }

  public updateMovement(dt: number, moveInput: { x: number; z: number }) {
    if (this.data.eliminated) return;

    // Exponential drag constant for knockback velocity (mu_kb = 5.2 s^-1)
    const muKb = 5.2;

    // Falling state updates
    if (this.data.state === 'falling') {
      this.data.velocity.y -= 38.0 * dt;
      this.data.position.x += (this.data.velocity.x + this.knockbackVelocity.x) * dt;
      this.data.position.y += this.data.velocity.y * dt;
      this.data.position.z += (this.data.velocity.z + this.knockbackVelocity.z) * dt;

      // Friction on horizontal plane while falling
      this.data.velocity.x *= Math.max(0, 1 - 2.0 * dt);
      this.data.velocity.z *= Math.max(0, 1 - 2.0 * dt);
      const kbFallDrag = Math.exp(-muKb * dt);
      this.knockbackVelocity.x *= kbFallDrag;
      this.knockbackVelocity.z *= kbFallDrag;

      if (this.data.position.y <= MECH_TUNING.fallEliminationY) {
        this.data.eliminated = true;
      }
      return;
    }

    // Facing rotation lerp
    let angleDiff = this.data.targetFacing - this.data.facing;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    this.data.facing += angleDiff * Math.min(1.0, MECH_TUNING.turnResponsiveness * dt);

    // Ability-dependent movement
    let maxSpeed = MECH_TUNING.maxMoveSpeed;
    let accel = MECH_TUNING.acceleration;
    let controlFactor = 1.0;

    if (this.data.state === 'charging') {
      const ch = this.data.abilities.charge;
      if (ch.windupRemaining > 0) {
        ch.windupRemaining -= dt;
        controlFactor = 0;
      } else if (ch.activeTime > 0) {
        ch.activeTime -= dt;
        controlFactor = 0;
        if (this.data.chargeDirection) {
          this.data.velocity.x = this.data.chargeDirection.x * CHARGE_TUNING.dashSpeed;
          this.data.velocity.z = this.data.chargeDirection.z * CHARGE_TUNING.dashSpeed;
        }
        if (ch.activeTime <= 0) {
          ch.isActive = false;
          // Missed charge penalty
          this.data.state = 'recovering';
          this.data.stateTimer = CHARGE_TUNING.recoveryTime;
        }
      }
    } else if (this.data.state === 'recovering') {
      this.data.stateTimer -= dt;
      controlFactor = 0.3; // 70% reduced movement control
      if (this.data.stateTimer <= 0) {
        this.data.state = 'active';
      }
    } else if (this.data.state === 'shielding') {
      const sh = this.data.abilities.shield;
      if (sh.windupRemaining > 0) {
        sh.windupRemaining -= dt;
      } else if (sh.activeTime > 0) {
        sh.activeTime -= dt;
        controlFactor = 0.5; // 50% slow
        if (sh.activeTime <= 0) {
          sh.isActive = false;
          this.data.state = 'active';
        }
      }
    } else if (this.data.state === 'stomping') {
      const st = this.data.abilities.stomp;
      controlFactor = 0;
      if (st.windupRemaining > 0) {
        st.windupRemaining -= dt;
        if (st.windupRemaining <= 0) {
          // Windup complete: signal simulation to discharge EMP shockwave
          this.stompPendingDischarge = true;
        }
      } else if (st.activeTime > 0) {
        st.activeTime -= dt;
        if (st.activeTime <= 0) {
          st.isActive = false;
          this.data.state = 'active';
        }
      }
    } else if (this.data.state === 'staggered') {
      this.data.stateTimer -= dt;
      controlFactor = 0.2;
      if (this.data.stateTimer <= 0) {
        this.data.state = 'active';
      }
    }

    // Directional Influence (DI) during high knockback
    const kbSpeed = Math.hypot(this.knockbackVelocity.x, this.knockbackVelocity.z);
    const inputMag = Math.hypot(moveInput.x, moveInput.z);
    if (kbSpeed > 2.0 && inputMag > 0.1 && controlFactor > 0) {
      const normInputX = moveInput.x / inputMag;
      const normInputZ = moveInput.z / inputMag;
      const kbDirX = this.knockbackVelocity.x / kbSpeed;
      const kbDirZ = this.knockbackVelocity.z / kbSpeed;

      // Component perpendicular to knockback vector
      const dot = normInputX * kbDirX + normInputZ * kbDirZ;
      const perpX = normInputX - dot * kbDirX;
      const perpZ = normInputZ - dot * kbDirZ;

      // Deflect trajectory: k_DI = 2.4
      const kDI = 2.4;
      const defX = kbDirX + perpX * kDI * dt;
      const defZ = kbDirZ + perpZ * kDI * dt;
      const defLen = Math.hypot(defX, defZ);
      if (defLen > 0.0001) {
        this.knockbackVelocity.x = (defX / defLen) * kbSpeed;
        this.knockbackVelocity.z = (defZ / defLen) * kbSpeed;
      }
    }

    // Exponential drag decay on knockback velocity: v_kb(t + dt) = v_kb(t) * exp(-mu_kb * dt)
    const kbDecay = Math.exp(-muKb * dt);
    this.knockbackVelocity.x *= kbDecay;
    this.knockbackVelocity.z *= kbDecay;
    if (Math.abs(this.knockbackVelocity.x) < 0.001) this.knockbackVelocity.x = 0;
    if (Math.abs(this.knockbackVelocity.z) < 0.001) this.knockbackVelocity.z = 0;

    // Apply motor movement input
    if (inputMag > 0.05 && controlFactor > 0) {
      const normX = (moveInput.x / inputMag) * controlFactor;
      const normZ = (moveInput.z / inputMag) * controlFactor;

      this.data.targetFacing = Math.atan2(normX, normZ);

      // Accelerate motor velocity toward target
      const targetVx = normX * maxSpeed;
      const targetVz = normZ * maxSpeed;

      this.data.velocity.x += (targetVx - this.data.velocity.x) * Math.min(1.0, accel * dt);
      this.data.velocity.z += (targetVz - this.data.velocity.z) * Math.min(1.0, accel * dt);
    } else if (this.data.state !== 'charging') {
      // Passive drag / deceleration on motor velocity
      const drag = MECH_TUNING.passiveDrag * dt;
      this.data.velocity.x *= Math.max(0, 1 - drag);
      this.data.velocity.z *= Math.max(0, 1 - drag);
    }

    // Integrate total position: v_total = v_motor + v_knockback
    this.data.position.x += (this.data.velocity.x + this.knockbackVelocity.x) * dt;
    this.data.position.z += (this.data.velocity.z + this.knockbackVelocity.z) * dt;
  }

  public checkSupport(grid: TileGrid, dt: number, onCrackTile?: (coord: AxialCoord) => void) {
    if (this.data.state === 'falling' || this.data.eliminated) return;

    const tile = grid.getTileAtWorld(this.data.position);
    this.data.currentTile = tile ? tile.coord : null;

    const isCurrentlySupported = tile
      ? tile.state === 'intact' || (tile.state === 'cracked' && tile.stateTime < tile.fallDelay)
      : false;

    if (tile && tile.state === 'intact') {
      // Dwell time on tile
      tile.dwellTimer += dt;
      if (tile.dwellTimer >= ARENA_TUNING.dwellCrackTime) {
        grid.crackTile(tile);
        onCrackTile?.(tile.coord);
      }
    }

    if (!isCurrentlySupported) {
      if (this.wasSupported) {
        // Just stepped off or tile just started falling: small grace period
        this.fallGraceTimer += dt;
        if (this.fallGraceTimer >= MECH_TUNING.fallGracePeriod) {
          this.data.state = 'falling';
          this.data.supported = false;
          this.wasSupported = false;
        }
      } else {
        this.data.state = 'falling';
        this.data.supported = false;
      }
    } else {
      this.wasSupported = true;
      this.fallGraceTimer = 0;
      this.data.supported = true;
    }
  }
}
