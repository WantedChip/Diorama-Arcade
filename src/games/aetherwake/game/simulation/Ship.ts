import { ShipConfig, Vec3, WeaponConfig } from '../../types/game';
import { FLIGHT_TUNING } from '../../config/tuning';
import { clamp, v3, v3Clone } from '../../utils/math';

export interface WeaponState {
  config: WeaponConfig;
  cooldownRemaining: number;
  ready: boolean;
}

export class Ship {
  public id: string;
  public faction: 'player' | 'enemy';
  public config: ShipConfig;

  // Spatial state
  public position: Vec3;
  public velocity: Vec3 = v3(0, 0, 0);
  public yaw = 0;             // Radians around Y axis
  public yawVelocity = 0;     // Angular velocity rad/s
  public roll = 0;            // Visual bank
  public pitch = 0;           // Visual climb/dive tilt
  public throttle = 0;        // -0.35 to 1.0

  // Health and state
  public hull: number;
  public maxHull: number;
  public engineIntegrity = 100; // Percentage 0 - 100
  public alive = true;

  // Tethered status
  public isTethered = false;
  public tetherRemaining = 0;
  public tetherSourceId: string | null = null;
  public tetherSlowFactor = 0.35;
  public tetherPullPos: Vec3 | null = null;

  // External physical impulse vector (terrain bounce, ramming rebound, broadside recoil)
  public impulseVelocity: Vec3 = v3(0, 0, 0);

  // Dynamic visual swell and mechanical recoil
  public swellOffset = 0;
  public swellTime = Math.random() * 10;
  public portRecoilTimer = 0;
  public stbdRecoilTimer = 0;

  // Weapons
  public weapons: WeaponState[] = [];

  // Collision shape
  public radius = 4.2;

  // Collision / impact cooldown
  public ramCooldown = 0;

  constructor(id: string, faction: 'player' | 'enemy', config: ShipConfig, startPos: Vec3, startYaw = 0) {
    this.id = id;
    this.faction = faction;
    this.config = config;
    this.position = v3Clone(startPos);
    this.yaw = startYaw;
    this.hull = config.hull;
    this.maxHull = config.hull;

    this.weapons = config.weapons.map((w) => ({
      config: w,
      cooldownRemaining: 0,
      ready: true,
    }));
  }

  /**
   * Forward vector in 3D world space (XZ plane)
   */
  public getForwardVector(): Vec3 {
    return {
      x: -Math.sin(this.yaw),
      y: 0,
      z: -Math.cos(this.yaw),
    };
  }

  /**
   * Starboard (right) vector in 3D world space
   */
  public getStarboardVector(): Vec3 {
    return {
      x: Math.cos(this.yaw),
      y: 0,
      z: -Math.sin(this.yaw),
    };
  }

  /**
   * Forward speed scalar (dot product with forward vector)
   */
  public getForwardSpeed(): number {
    const fwd = this.getForwardVector();
    return this.velocity.x * fwd.x + this.velocity.z * fwd.z;
  }

  /**
   * Total current speed magnitude
   */
  public getSpeed(): number {
    return Math.sqrt(
      this.velocity.x * this.velocity.x +
      this.velocity.y * this.velocity.y +
      this.velocity.z * this.velocity.z
    );
  }

  /**
   * Apply control inputs for one simulation frame
   */
  public updateMovement(
    inputs: {
      throttleUp: boolean;
      throttleDown: boolean;
      turnLeft: boolean;
      turnRight: boolean;
      ascend: boolean;
      descend: boolean;
    },
    dt: number
  ) {
    if (!this.alive) {
      // Destruction death spiral
      this.velocity.y -= 9.8 * 0.4 * dt;
      this.yaw += this.yawVelocity * dt;
      this.pitch += 0.2 * dt;
      this.position.x += this.velocity.x * dt;
      this.position.y += this.velocity.y * dt;
      this.position.z += this.velocity.z * dt;
      return;
    }

    const tuning = FLIGHT_TUNING;

    // 1. Throttle adjustment
    const throttleRate = 0.85; // Throttle change rate per sec
    if (inputs.throttleUp) {
      this.throttle = clamp(this.throttle + throttleRate * dt, -0.3, 1.0);
    } else if (inputs.throttleDown) {
      this.throttle = clamp(this.throttle - throttleRate * dt, -0.3, 1.0);
    }

    // Engine damage penalty: below 50% engine integrity, top speed reduces up to 40%
    let engineSpeedMultiplier = 1.0;
    if (this.engineIntegrity < 50) {
      engineSpeedMultiplier = 0.6 + 0.4 * (this.engineIntegrity / 50);
    }

    // Tether speed penalty: reduces speed by tetherSlowFactor
    let tetherSpeedMultiplier = 1.0;
    if (this.isTethered) {
      tetherSpeedMultiplier = 1.0 - this.tetherSlowFactor;
    }

    const currentMaxSpeed = this.config.maxSpeed * engineSpeedMultiplier * tetherSpeedMultiplier;
    const currentReverseSpeed = this.config.reverseSpeed * engineSpeedMultiplier * tetherSpeedMultiplier;

    // Target forward velocity based on throttle
    const targetForwardSpeed =
      this.throttle >= 0
        ? this.throttle * currentMaxSpeed
        : this.throttle * currentReverseSpeed;

    // 2. Rudder & Angular Momentum
    // Turn authority scales partially with forward speed (guarded against zero division)
    const forwardSpeedRatio = currentMaxSpeed > 0.001
      ? clamp(Math.abs(this.getForwardSpeed()) / currentMaxSpeed, 0, 1)
      : 0;
    const speedTurnFactor = (1 - tuning.speedTurnFactor) + tuning.speedTurnFactor * forwardSpeedRatio;
    const effectiveYawTorque = this.config.yawTorque * speedTurnFactor;

    let turnInput = 0;
    if (inputs.turnLeft) turnInput += 1;
    if (inputs.turnRight) turnInput -= 1;

    // Apply torque
    this.yawVelocity += turnInput * effectiveYawTorque * dt;
    // Apply angular drag
    this.yawVelocity -= this.yawVelocity * tuning.angularDrag * dt;
    // Clamp max yaw rate
    this.yawVelocity = clamp(this.yawVelocity, -tuning.maxYawRate, tuning.maxYawRate);
    // Update yaw
    this.yaw += this.yawVelocity * dt;

    // 3. Forward Thrust & Linear Momentum with Impulse Retention
    const fwd = this.getForwardVector();
    const currentFwdSpeed = this.getForwardSpeed();
    const speedDiff = targetForwardSpeed - currentFwdSpeed;
    const accel = this.throttle >= 0 ? this.config.acceleration : tuning.reverseAcceleration;

    // Accelerate toward target speed along forward vector
    const speedChange = clamp(speedDiff * 3.5 * dt, -accel * dt, accel * dt);
    const newFwdSpeed = currentFwdSpeed + speedChange;

    // Decay external physical impulse velocity (terrain bounce, ram, recoil)
    const impulseDrag = Math.max(0, 1 - tuning.linearDrag * dt * 4.0);
    this.impulseVelocity.x *= impulseDrag;
    this.impulseVelocity.y *= impulseDrag;
    this.impulseVelocity.z *= impulseDrag;

    // Retain collision bounce / external impulses blended with forward thrust
    this.velocity.x = fwd.x * newFwdSpeed + this.impulseVelocity.x;
    this.velocity.z = fwd.z * newFwdSpeed + this.impulseVelocity.z;

    // 4. Elevation (Vertical Movement)
    let targetClimb = 0;
    if (inputs.ascend) targetClimb += this.config.climbSpeed;
    if (inputs.descend) targetClimb -= this.config.descendSpeed;

    this.velocity.y += (targetClimb - this.velocity.y) * tuning.verticalResponse * dt;

    // 5. Tether Pull Effect (Dynamic spring pull)
    if (this.isTethered && this.tetherPullPos) {
      const toSourceX = this.tetherPullPos.x - this.position.x;
      const toSourceZ = this.tetherPullPos.z - this.position.z;
      const dist = Math.sqrt(toSourceX * toSourceX + toSourceZ * toSourceZ);
      if (dist > 5) {
        const pullStr = 4.5 * dt;
        const pullX = (toSourceX / dist) * pullStr;
        const pullZ = (toSourceZ / dist) * pullStr;
        this.velocity.x += pullX;
        this.velocity.z += pullZ;
        this.impulseVelocity.x += pullX * 0.5;
        this.impulseVelocity.z += pullZ * 0.5;
      }
    }

    // 6. Integrate Position
    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;
    this.position.z += this.velocity.z * dt;

    // Altitude floor & soft ceiling clamping
    this.position.y = clamp(this.position.y, tuning.minAltitude, tuning.maxAltitude);

    // 7. Visual Buoyant Swell & Aerodynamic Rudder Roll
    this.swellTime += dt;
    this.swellOffset = 0.35 * Math.sin(1.1 * this.swellTime) + 0.15 * Math.cos(0.65 * this.swellTime);

    // Aerodynamic rudder roll: lists into turns with inertia
    const targetRoll = clamp(this.yawVelocity * tuning.bankFactor * 1.6, -0.42, 0.42);
    const targetPitch = clamp(-this.velocity.y * tuning.pitchFactor * 0.4, -0.25, 0.25);
    this.roll += (targetRoll - this.roll) * 6 * dt;
    this.pitch += (targetPitch - this.pitch) * 6 * dt;

    // 8. Timers update
    this.updateTimers(dt);
  }

  private updateTimers(dt: number) {
    // Weapons reload
    for (const w of this.weapons) {
      if (w.cooldownRemaining > 0) {
        w.cooldownRemaining = Math.max(0, w.cooldownRemaining - dt);
        w.ready = w.cooldownRemaining === 0;
      }
    }

    // Gunport mechanical recoil decay
    if (this.portRecoilTimer > 0) {
      this.portRecoilTimer = Math.max(0, this.portRecoilTimer - dt);
    }
    if (this.stbdRecoilTimer > 0) {
      this.stbdRecoilTimer = Math.max(0, this.stbdRecoilTimer - dt);
    }

    // Tether duration
    if (this.isTethered) {
      this.tetherRemaining = Math.max(0, this.tetherRemaining - dt);
      if (this.tetherRemaining === 0) {
        this.isTethered = false;
        this.tetherSourceId = null;
        this.tetherPullPos = null;
      }
    }

    // Ram cooldown
    if (this.ramCooldown > 0) {
      this.ramCooldown = Math.max(0, this.ramCooldown - dt);
    }
  }

  /**
   * Apply lateral broadside recoil impulse and visual heel torque
   */
  public applyRecoil(side: 'port' | 'starboard', force = 3.5) {
    const stbd = this.getStarboardVector();
    // Starboard blast (-X kick), Port blast (+X kick)
    const sign = side === 'starboard' ? -1 : 1;
    this.impulseVelocity.x += stbd.x * sign * force;
    this.impulseVelocity.z += stbd.z * sign * force;
    // Heel over roll kick
    this.roll += sign * 0.08;
    if (side === 'port') {
      this.portRecoilTimer = 0.35;
    } else {
      this.stbdRecoilTimer = 0.35;
    }
  }

  public applyTether(sourceId: string, duration: number, slowFactor: number, pullPos: Vec3) {
    this.isTethered = true;
    this.tetherSourceId = sourceId;
    this.tetherRemaining = duration;
    this.tetherSlowFactor = slowFactor;
    this.tetherPullPos = v3Clone(pullPos);
  }

  public takeDamage(amount: number, isEngineBay = false) {
    if (!this.alive) return;
    this.hull = Math.max(0, this.hull - amount);

    if (isEngineBay) {
      this.engineIntegrity = Math.max(10, this.engineIntegrity - amount * 1.5);
    }

    if (this.hull <= 0) {
      this.alive = false;
      this.yawVelocity = (Math.random() - 0.5) * 1.5;
    }
  }
}
