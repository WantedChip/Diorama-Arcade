import {
  ARENA_TUNING,
  BOOST_TUNING,
  CARGO_SPAWN_WEIGHTS,
  CARGO_TUNING,
  MATCH_TUNING,
  TETHER_TUNING,
  TUG_TUNING,
  AI_DIFFICULTY_TUNING,
} from '../../config/tuning';
import {
  AIDifficulty,
  CargoRuntime,
  CargoType,
  GameEventMessage,
  HUDState,
  MatchPhase,
  ParticleEffect,
  TetherRuntime,
  TugRuntime,
  Vec3,
} from '../../types/game';
import { soundManager } from '../../audio/SoundManager';

export interface PlayerInput {
  forward: boolean;
  reverse: boolean;
  turnLeft: boolean;
  turnRight: boolean;
  boostPressed: boolean;
  tetherPressed: boolean;
}

export class GameSimulation {
  public phase: MatchPhase = 'menu';
  public difficulty: AIDifficulty = 'normal';
  public countdownTimer = 3;
  public matchTimer = MATCH_TUNING.defaultMatchLengthSeconds;
  public elapsedMatchSeconds = 0;
  public isSuddenDeath = false;
  public contestedStrain = 0;

  // Entities
  public player: TugRuntime;
  public ai: TugRuntime;
  public cargos: CargoRuntime[] = [];
  public particles: ParticleEffect[] = [];
  public recentMessages: GameEventMessage[] = [];

  // Spawner & clock
  private spawnCooldown = 1.0;
  private messageCounter = 0;
  public cameraTrauma = 0;
  public cameraShakeMultiplier = 1.0;
  public cameraShakeVec: Vec3 = { x: 0, y: 0, z: 0 };

  // AI blackboard
  private aiTargetCargoId: string | null = null;
  private aiState: 'seek' | 'tow' | 'contest' | 'harass' | 'reverseStuck' = 'seek';
  private aiStuckTimer = 0;
  private aiReverseTimer = 0;
  private aiThinkTimer = 0;
  private aiLastPos: Vec3 = { x: 0, y: 0, z: 0 };

  // Edge triggers for inputs
  private lastBoostInput = false;
  private lastTetherInput = false;

  constructor(difficulty: AIDifficulty = 'normal') {
    this.difficulty = difficulty;
    this.player = this.createTug('player', true, -12, 0);
    this.ai = this.createTug('ai', false, 12, Math.PI);
    this.resetMatch();
  }

  private createTug(id: string, isPlayer: boolean, startX: number, startHeading: number): TugRuntime {
    return {
      id,
      isPlayer,
      position: { x: startX, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      heading: startHeading,
      staggerTime: 0,
      boostCooldown: 0,
      boostActiveTime: 0,
      tetherTargetId: null,
      tetherCooldown: 0,
      score: 0,
      stats: {
        cargoScored: 0,
        pointsScored: 0,
        tethersBroken: 0,
        steals: 0,
        hardHits: 0,
      },
    };
  }

  public resetMatch() {
    this.phase = 'countdown';
    this.countdownTimer = 3.0;
    this.matchTimer = MATCH_TUNING.defaultMatchLengthSeconds;
    this.elapsedMatchSeconds = 0;
    this.contestedStrain = 0;
    this.isSuddenDeath = false;
    this.cargos = [];
    this.particles = [];
    this.recentMessages = [];

    this.player = this.createTug('player', true, -12, 0);
    this.ai = this.createTug('ai', false, 12, Math.PI);

    this.aiTargetCargoId = null;
    this.aiState = 'seek';
    this.aiStuckTimer = 0;
    this.aiReverseTimer = 0;
    this.aiLastPos = { ...this.ai.position };

    // Initial cargo spawn
    this.spawnCargo('lightScrap', 0, 0);
    this.spawnCargo('goldCell', 0, 4);
    this.spawnCargo('heavyCore', 0, -4);

    this.addMessage('Derby ready! Grab cargo, crush into your bay!', 'info');
  }

  public addMessage(text: string, type: GameEventMessage['type'] = 'info') {
    this.messageCounter++;
    const msg: GameEventMessage = {
      id: `msg-${this.messageCounter}-${Date.now()}`,
      text,
      type,
      time: 3.2,
    };
    this.recentMessages = [msg, ...this.recentMessages.slice(0, 4)];
  }

  public addCameraTrauma(amount: number) {
    this.cameraTrauma = Math.min(1.0, this.cameraTrauma + amount);
  }

  // --- Fixed Step Tick (60 Hz, dt = 1/60) ---
  public update(dt: number, input: PlayerInput) {
    if (this.phase === 'paused' || this.phase === 'victory' || this.phase === 'defeat' || this.phase === 'menu') {
      return;
    }

    // Camera trauma decay & shake vector
    if (this.cameraTrauma > 0) {
      this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.5);
      const shakeMag = Math.pow(this.cameraTrauma, 2) * 1.2 * this.cameraShakeMultiplier;
      this.cameraShakeVec = {
        x: (Math.random() - 0.5) * 2 * shakeMag,
        y: 0,
        z: (Math.random() - 0.5) * 2 * shakeMag,
      };
    } else {
      this.cameraShakeVec = { x: 0, y: 0, z: 0 };
    }

    // Update message lifetimes
    this.recentMessages.forEach((m) => {
      m.time -= dt;
    });
    this.recentMessages = this.recentMessages.filter((m) => m.time > 0);

    // Update countdown
    if (this.phase === 'countdown') {
      const prevInt = Math.ceil(this.countdownTimer);
      this.countdownTimer -= dt;
      const currentInt = Math.ceil(this.countdownTimer);
      if (currentInt !== prevInt && currentInt > 0) {
        soundManager.playCountdown(false);
      }
      if (this.countdownTimer <= 0) {
        this.phase = 'match';
        soundManager.playCountdown(true);
        this.addMessage('MATCH START! PULL & CRUSH!', 'info');
      }
      return;
    }

    // Match timer
    if (this.phase === 'match' || this.phase === 'suddenDeath') {
      this.elapsedMatchSeconds += dt;
    }

    if (this.phase === 'match') {
      this.matchTimer -= dt;
      if (this.matchTimer <= 0) {
        this.matchTimer = 0;
        if (this.player.score === this.ai.score) {
          this.phase = 'suddenDeath';
          this.isSuddenDeath = true;
          this.addMessage('SUDDEN DEATH! NEXT POINT WINS!', 'warning');
          this.addCameraTrauma(0.5);
          soundManager.playSuddenDeath();
        } else {
          this.finishMatch();
          return;
        }
      }
    }

    // Process Player Controls
    this.updatePlayerControls(dt, input);

    // Process AI
    this.updateAI(dt);

    // Update Physics for Tugs
    this.updateTugPhysics(this.player, dt);
    this.updateTugPhysics(this.ai, dt);

    // Update Tether Forces (Spring mechanics + tug-of-war)
    this.updateTethers(dt);

    // Central Arena Drift Hazard (subtle rotational current on loose cargo)
    this.applyCentralDrift(dt);

    // Update Cargo Physics
    this.updateCargos(dt);

    // Collisions
    this.resolveCollisions();

    // Scoring Bays Check
    this.checkScoringBays();

    // Cargo Spawner
    this.updateCargoSpawner(dt);

    // Particles
    this.updateParticles(dt);

    // Update engine and strain sound synthesizer
    const playerSpeed = Math.hypot(this.player.velocity.x, this.player.velocity.z);
    soundManager.updateEnginePitch(playerSpeed / TUG_TUNING.maxSpeedUnloaded, this.player.boostActiveTime > 0);

    const tetherStrain = this.getPlayerTetherStrain();
    soundManager.updateStrainSound(tetherStrain);
  }

  private updatePlayerControls(dt: number, input: PlayerInput) {
    // Steer
    if (this.player.staggerTime <= 0) {
      if (input.turnLeft) {
        this.player.heading += TUG_TUNING.turnRate * dt;
      }
      if (input.turnRight) {
        this.player.heading -= TUG_TUNING.turnRate * dt;
      }
    } else {
      // Reduced steering under stagger
      if (input.turnLeft) {
        this.player.heading += TUG_TUNING.turnRate * 0.2 * dt;
      }
      if (input.turnRight) {
        this.player.heading -= TUG_TUNING.turnRate * 0.2 * dt;
      }
    }

    // Normalize heading to [-PI, PI]
    this.player.heading = Math.atan2(Math.sin(this.player.heading), Math.cos(this.player.heading));

    // Boost trigger
    const boostTriggered = input.boostPressed && !this.lastBoostInput;
    this.lastBoostInput = input.boostPressed;

    if (boostTriggered && this.player.boostCooldown <= 0 && this.player.staggerTime <= 0) {
      this.player.boostActiveTime = BOOST_TUNING.duration;
      this.player.boostCooldown = BOOST_TUNING.cooldown;
      soundManager.playBoost();
      this.addCameraTrauma(0.22);
      this.spawnBoostTrail(this.player);
    }

    // Tether Fire / Release trigger
    const tetherTriggered = input.tetherPressed && !this.lastTetherInput;
    this.lastTetherInput = input.tetherPressed;

    if (tetherTriggered) {
      if (this.player.tetherTargetId) {
        // Release tether
        this.releaseTether(this.player, 'manual');
        soundManager.playTetherRelease();
      } else if (this.player.tetherCooldown <= 0) {
        // Fire tether
        soundManager.playTetherFire();
        const candidate = this.findTetherCandidate(this.player);
        if (candidate) {
          this.player.tetherTargetId = candidate.id;
          candidate.tetheredByPlayer = true;
          this.player.tetherCooldown = TETHER_TUNING.attachCooldown;
          soundManager.playTetherAttach();
          this.addCameraTrauma(0.12);

          // Check if AI also had this cargo (contest/steal!)
          if (candidate.tetheredByAI) {
            this.addMessage('TUG-OF-WAR! Cargo Contested!', 'warning');
          }
        }
      }
    }

    // Forward / Reverse acceleration
    const forwardX = Math.cos(this.player.heading);
    const forwardZ = -Math.sin(this.player.heading);

    const accel = this.player.staggerTime > 0 ? TUG_TUNING.acceleration * 0.2 : TUG_TUNING.acceleration;

    if (input.forward) {
      this.player.velocity.x += forwardX * accel * dt;
      this.player.velocity.z += forwardZ * accel * dt;
    }
    if (input.reverse) {
      this.player.velocity.x -= forwardX * TUG_TUNING.reverseAcceleration * dt;
      this.player.velocity.z -= forwardZ * TUG_TUNING.reverseAcceleration * dt;
    }
  }

  // --- AI Logic ---
  private updateAI(dt: number) {
    const aiDiff = AI_DIFFICULTY_TUNING[this.difficulty];
    this.aiThinkTimer -= dt;

    // Stuck detection
    const distMoved = Math.hypot(this.ai.position.x - this.aiLastPos.x, this.ai.position.z - this.aiLastPos.z);
    if (distMoved < 0.25 * dt && this.ai.staggerTime <= 0) {
      this.aiStuckTimer += dt;
      if (this.aiStuckTimer > aiDiff.stuckTimeout) {
        this.aiState = 'reverseStuck';
        this.aiReverseTimer = 0.55;
        this.aiStuckTimer = 0;
      }
    } else {
      this.aiStuckTimer = Math.max(0, this.aiStuckTimer - dt * 0.5);
    }
    this.aiLastPos = { ...this.ai.position };

    // Reverse stuck mode
    if (this.aiReverseTimer > 0) {
      this.aiReverseTimer -= dt;
      const forwardX = Math.cos(this.ai.heading);
      const forwardZ = -Math.sin(this.ai.heading);
      this.ai.velocity.x -= forwardX * TUG_TUNING.reverseAcceleration * dt;
      this.ai.velocity.z -= forwardZ * TUG_TUNING.reverseAcceleration * dt;
      this.ai.heading += dt * 2.5; // pivot away
      this.ai.heading = Math.atan2(Math.sin(this.ai.heading), Math.cos(this.ai.heading));
      return;
    }

    // AI periodic decision making
    if (this.aiThinkTimer <= 0) {
      this.aiThinkTimer = aiDiff.reactionTimeMs / 1000;
      this.evaluateAIDecision(aiDiff);
    }

    // Steering towards target position
    let targetPos: Vec3 = { x: 18, y: 0, z: 0 }; // AI bay center

    if (this.ai.tetherTargetId) {
      // Towing cargo to AI bay on East (positive X)
      // Extend destination to x = 25.5 deep inside bay so trailing cargo clears trigger plane (x >= 19.5)
      const cargo = this.cargos.find((c) => c.id === this.ai.tetherTargetId);
      if (cargo) {
        targetPos = { x: 25.5, y: 0, z: 0 };
        // If tether is getting too stretched or angled, AI adjusts path
        const distToBay = Math.hypot(25.5 - this.ai.position.x, 0 - this.ai.position.z);
        if (distToBay < 8 && this.ai.boostCooldown <= 0 && Math.random() < aiDiff.boostAggressiveness) {
          this.triggerAIBoost();
        }
      }
    } else if (this.aiTargetCargoId) {
      const cargo = this.cargos.find((c) => c.id === this.aiTargetCargoId);
      if (cargo && cargo.active) {
        targetPos = cargo.position;

        // Check if in range to fire tether
        const dist = Math.hypot(cargo.position.x - this.ai.position.x, cargo.position.z - this.ai.position.z);
        if (dist <= TETHER_TUNING.fireRange) {
          const desiredHeading = Math.atan2(-(cargo.position.z - this.ai.position.z), cargo.position.x - this.ai.position.x);
          const angleDiff = Math.abs(this.getAngleDiff(desiredHeading, this.ai.heading));
          if (angleDiff < (TETHER_TUNING.fireArcDeg * Math.PI) / 180 + (aiDiff.aimErrorDeg * Math.PI) / 180) {
            // Fire tether
            if (this.ai.tetherCooldown <= 0) {
              this.ai.tetherTargetId = cargo.id;
              cargo.tetheredByAI = true;
              this.ai.tetherCooldown = TETHER_TUNING.attachCooldown;
              soundManager.playTetherAttach();

              if (cargo.tetheredByPlayer) {
                this.addMessage('AI joined Tug-of-War!', 'warning');
              }
            }
          }
        }
      } else {
        this.aiTargetCargoId = null;
      }
    } else {
      // Reposition toward central zone
      targetPos = { x: 5, y: 0, z: 0 };
    }

    // Steer AI toward targetPos
    const dx = targetPos.x - this.ai.position.x;
    const dz = targetPos.z - this.ai.position.z;
    const desiredHeading = Math.atan2(-dz, dx);
    const angleDiff = this.getAngleDiff(desiredHeading, this.ai.heading);

    const turnStep = TUG_TUNING.turnRate * dt * (this.ai.staggerTime > 0 ? 0.3 : 1.0);
    if (Math.abs(angleDiff) > turnStep) {
      this.ai.heading += Math.sign(angleDiff) * turnStep;
    } else {
      this.ai.heading = desiredHeading;
    }

    // Drive forward
    const forwardX = Math.cos(this.ai.heading);
    const forwardZ = -Math.sin(this.ai.heading);
    const accel = TUG_TUNING.acceleration * aiDiff.speedMultiplier * (this.ai.staggerTime > 0 ? 0.2 : 1.0);
    this.ai.velocity.x += forwardX * accel * dt;
    this.ai.velocity.z += forwardZ * accel * dt;

    // AI Boost when aligned with target cargo or ramming player
    if (this.ai.boostCooldown <= 0 && this.ai.staggerTime <= 0) {
      if (Math.abs(angleDiff) < 0.25 && Math.random() < aiDiff.boostAggressiveness * dt) {
        this.triggerAIBoost();
      }
    }

    // Normalize AI heading to [-PI, PI]
    this.ai.heading = Math.atan2(Math.sin(this.ai.heading), Math.cos(this.ai.heading));
  }

  private triggerAIBoost() {
    this.ai.boostActiveTime = BOOST_TUNING.duration;
    this.ai.boostCooldown = BOOST_TUNING.cooldown;
    this.spawnBoostTrail(this.ai);
  }

  private evaluateAIDecision(aiDiff: typeof AI_DIFFICULTY_TUNING['normal']) {
    if (this.ai.tetherTargetId) {
      // Already hauling
      this.aiState = 'tow';
      return;
    }

    // Check if player is carrying high value cargo near their bay (harass opportunity!)
    if (this.player.tetherTargetId) {
      const playerCargo = this.cargos.find((c) => c.id === this.player.tetherTargetId);
      if (playerCargo && (playerCargo.type === 'heavyCore' || playerCargo.type === 'goldCell')) {
        const distToPlayerCargo = Math.hypot(playerCargo.position.x - this.ai.position.x, playerCargo.position.z - this.ai.position.z);
        if (distToPlayerCargo < 16) {
          this.aiTargetCargoId = playerCargo.id;
          this.aiState = 'contest';
          return;
        }
      }
    }

    // Pick best available cargo
    let bestScore = -9999;
    let bestCargo: CargoRuntime | null = null;

    for (const cargo of this.cargos) {
      if (!cargo.active || cargo.scoringState) continue;

      const distToAI = Math.hypot(cargo.position.x - this.ai.position.x, cargo.position.z - this.ai.position.z);
      const distToPlayerBay = Math.hypot(-20 - cargo.position.x, 0 - cargo.position.z);

      // Scoring formula: cargoValue * 3.0 - distanceToSelf * 1.0 - distanceToEnemyBayRisk * 0.5 - opponentPressure
      const opponentPressure = cargo.tetheredByPlayer ? 2.5 : 0;
      let score = cargo.value * 4.0 - distToAI * 0.8 - (distToPlayerBay < 10 ? 3.0 : 0) - opponentPressure;

      // Add small noise for lower difficulty
      score += (Math.random() - 0.5) * aiDiff.overcommitChance * 8;

      if (score > bestScore) {
        bestScore = score;
        bestCargo = cargo;
      }
    }

    if (bestCargo) {
      this.aiTargetCargoId = bestCargo.id;
      this.aiState = bestCargo.tetheredByPlayer ? 'contest' : 'seek';
    }
  }

  private getAngleDiff(target: number, current: number): number {
    let diff = target - current;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    return diff;
  }

  // --- Tug Physics Update ---
  private updateTugPhysics(tug: TugRuntime, dt: number) {
    // Stagger cooldown
    if (tug.staggerTime > 0) {
      tug.staggerTime -= dt;
    }
    // Boost timers
    if (tug.boostActiveTime > 0) {
      tug.boostActiveTime -= dt;
      // Boost applies heavy velocity forward
      const forwardX = Math.cos(tug.heading);
      const forwardZ = -Math.sin(tug.heading);
      tug.velocity.x += forwardX * BOOST_TUNING.speed * 4.5 * dt;
      tug.velocity.z += forwardZ * BOOST_TUNING.speed * 4.5 * dt;
    }
    if (tug.boostCooldown > 0) {
      tug.boostCooldown -= dt;
    }
    if (tug.tetherCooldown > 0) {
      tug.tetherCooldown -= dt;
    }

    // Determine max speed based on hauled cargo
    let maxSpeed = TUG_TUNING.maxSpeedUnloaded;
    if (tug.tetherTargetId) {
      const cargo = this.cargos.find((c) => c.id === tug.tetherTargetId);
      if (cargo) {
        if (cargo.type === 'heavyCore') {
          maxSpeed = TUG_TUNING.maxSpeedHeavyCargo;
        } else if (cargo.type === 'goldCell') {
          maxSpeed = (TUG_TUNING.maxSpeedLightCargo + TUG_TUNING.maxSpeedHeavyCargo) / 2;
        } else {
          maxSpeed = TUG_TUNING.maxSpeedLightCargo;
        }
      }
    }
    if (tug.boostActiveTime > 0) {
      maxSpeed = BOOST_TUNING.speed;
    }

    // Drag
    const speed = Math.hypot(tug.velocity.x, tug.velocity.z);
    if (speed > 0.001) {
      const dragFactor = Math.max(0, 1 - TUG_TUNING.drag * dt);
      tug.velocity.x *= dragFactor;
      tug.velocity.z *= dragFactor;

      // Cap at max speed, with smooth deceleration coast-down from boost
      const newSpeed = Math.hypot(tug.velocity.x, tug.velocity.z);
      if (tug.boostActiveTime > 0) {
        if (newSpeed > BOOST_TUNING.speed) {
          const scale = BOOST_TUNING.speed / newSpeed;
          tug.velocity.x *= scale;
          tug.velocity.z *= scale;
        }
      } else {
        // Smooth boost deceleration: allow speed to naturally bleed down via drag
        // rather than slamming to maxSpeed immediately when boost ends.
        const coastDownThreshold = BOOST_TUNING.cooldown - 0.45;
        const isCoastingDownFromBoost = tug.boostCooldown > coastDownThreshold && newSpeed > maxSpeed;

        if (isCoastingDownFromBoost) {
          if (newSpeed > BOOST_TUNING.speed) {
            const scale = BOOST_TUNING.speed / newSpeed;
            tug.velocity.x *= scale;
            tug.velocity.z *= scale;
          }
        } else if (newSpeed > maxSpeed) {
          const scale = maxSpeed / newSpeed;
          tug.velocity.x *= scale;
          tug.velocity.z *= scale;
        }
      }
    }

    // Move
    tug.position.x += tug.velocity.x * dt;
    tug.position.z += tug.velocity.z * dt;

    // Collide with arena walls
    this.clampToArenaBounds(tug, TUG_TUNING.radius);
  }

  // --- Tether Springs & Tug-Of-War Mechanics ---
  private updateTethers(dt: number) {
    const tugs = [this.player, this.ai];

    for (const tug of tugs) {
      if (!tug.tetherTargetId) continue;

      const cargo = this.cargos.find((c) => c.id === tug.tetherTargetId);
      if (!cargo || !cargo.active) {
        this.releaseTether(tug, 'cargoLost');
        continue;
      }

      const dx = cargo.position.x - tug.position.x;
      const dz = cargo.position.z - tug.position.z;
      const dist = Math.hypot(dx, dz);

      // Check break condition: max distance
      if (dist > TETHER_TUNING.breakDistance) {
        this.breakTether(tug, cargo, 'Overstretched');
        continue;
      }

      // Check break condition: severe stagger from hard hit
      if (tug.staggerTime > 0.45) {
        this.breakTether(tug, cargo, 'Driver Staggered');
        continue;
      }

      // Spring force: F = -k * (dist - restLength)
      const deltaLength = dist - TETHER_TUNING.restLength;
      if (deltaLength > 0 && dist > 0.001) {
        const nx = dx / dist;
        const nz = dz / dist;

        // Relative velocity along line
        const relVx = cargo.velocity.x - tug.velocity.x;
        const relVz = cargo.velocity.z - tug.velocity.z;
        const dampingForce = (relVx * nx + relVz * nz) * TETHER_TUNING.damping;

        // Spring force clamped to <= 95.0N to prevent numerical explosion
        const rawSpringForce = deltaLength * TETHER_TUNING.springStrength + dampingForce;
        const springForce = Math.min(Math.max(rawSpringForce, -95.0), 95.0);

        // Force pulling cargo towards tug
        const cargoMass = cargo.mass;
        const tugMass = TUG_TUNING.mass;
        const totalMass = cargoMass + tugMass;

        // Cap impulse applied to cargo per tick
        const maxImpulse = TUG_TUNING.maxSpeedLightCargo * 1.5;
        const cargoImpulseX = (nx * springForce * dt) / cargoMass;
        const cargoImpulseZ = (nz * springForce * dt) / cargoMass;
        const impulseMag = Math.hypot(cargoImpulseX, cargoImpulseZ);
        if (impulseMag > maxImpulse) {
          const factor = maxImpulse / impulseMag;
          cargo.velocity.x -= cargoImpulseX * factor;
          cargo.velocity.z -= cargoImpulseZ * factor;
        } else {
          cargo.velocity.x -= cargoImpulseX;
          cargo.velocity.z -= cargoImpulseZ;
        }

        // Tug gets reaction force
        tug.velocity.x += ((nx * springForce * dt) / tugMass) * (cargoMass / totalMass) * 0.7;
        tug.velocity.z += ((nz * springForce * dt) / tugMass) * (cargoMass / totalMass) * 0.7;

        // Dynamic strain calculation (0 to 1)
        const strain = Math.min(1.0, Math.max(0, (dist - TETHER_TUNING.restLength) / (TETHER_TUNING.maxTetherLength - TETHER_TUNING.restLength)));
        if (strain > 0.88 && Math.random() < 0.2) {
          this.spawnSpark(cargo.position, '#facc15');
        }
      }
    }

    // Resolve Contested Tug-of-War mechanics
    const contestedCargo = this.cargos.find((c) => c.active && c.tetheredByPlayer && c.tetheredByAI);
    if (contestedCargo) {
      const playerBoosting = this.player.boostActiveTime > 0;
      const aiBoosting = this.ai.boostActiveTime > 0;

      if (playerBoosting && !aiBoosting) {
        // Boost Overdrive! Player exerts 2.4x pulling force
        this.contestedStrain += dt * 2.5;
        const pDx = this.player.position.x - contestedCargo.position.x;
        const pDz = this.player.position.z - contestedCargo.position.z;
        const pDist = Math.hypot(pDx, pDz) || 1;
        contestedCargo.velocity.x += (pDx / pDist) * 16.0 * dt;
        contestedCargo.velocity.z += (pDz / pDist) * 16.0 * dt;

        if (this.contestedStrain >= 1.0 || this.player.boostActiveTime < (BOOST_TUNING.duration - 0.15)) {
          // Snap AI's tether!
          this.breakTether(this.ai, contestedCargo, 'Boost Overdrive Snap');
          this.contestedStrain = 0;
          this.addMessage('TUG-OF-WAR WON! Rival cable snapped!', 'score');
          this.addCameraTrauma(0.4);
          soundManager.playTetherRupture();
          // Slingshot recoil toward player
          contestedCargo.velocity.x += (pDx / pDist) * 5.0;
          contestedCargo.velocity.z += (pDz / pDist) * 5.0;
        }
      } else if (aiBoosting && !playerBoosting) {
        this.contestedStrain += dt * 2.5;
        const aiDx = this.ai.position.x - contestedCargo.position.x;
        const aiDz = this.ai.position.z - contestedCargo.position.z;
        const aiDist = Math.hypot(aiDx, aiDz) || 1;
        contestedCargo.velocity.x += (aiDx / aiDist) * 16.0 * dt;
        contestedCargo.velocity.z += (aiDz / aiDist) * 16.0 * dt;

        if (this.contestedStrain >= 1.0) {
          // Snap player's tether!
          this.breakTether(this.player, contestedCargo, 'AI Overdrive Snap');
          this.contestedStrain = 0;
          this.addMessage('TUG-OF-WAR LOST! Cable snapped under strain!', 'warning');
          this.addCameraTrauma(0.4);
          soundManager.playTetherRupture();
        }
      } else {
        // Static contested pull: accumulate strain over time
        this.contestedStrain = Math.min(1.0, this.contestedStrain + dt * 0.2);
        if (this.contestedStrain >= 1.0) {
          // Long deadlock fatigue: snap the tug with lower forward velocity
          const pSpeed = Math.hypot(this.player.velocity.x, this.player.velocity.z);
          const aiSpeed = Math.hypot(this.ai.velocity.x, this.ai.velocity.z);
          const loserTug = pSpeed < aiSpeed ? this.player : this.ai;
          this.breakTether(loserTug, contestedCargo, 'Cable Fatigue Snap');
          this.contestedStrain = 0;
          this.addMessage('Tug-of-War Cable Fatigued & Snapped!', 'warning');
          soundManager.playTetherRupture();
        }
      }
    } else {
      this.contestedStrain = Math.max(0, this.contestedStrain - dt * 2.0);
    }
  }

  public breakTether(tug: TugRuntime, cargo: CargoRuntime, reason: string) {
    if (tug.isPlayer) {
      cargo.tetheredByPlayer = false;
      this.addMessage(`Tether Snapped! (${reason})`, 'warning');
      this.player.stats.tethersBroken++;
      this.addCameraTrauma(0.28);
    } else {
      cargo.tetheredByAI = false;
      this.addMessage(`AI Tether Snapped!`, 'info');
      this.ai.stats.tethersBroken++;
    }

    tug.tetherTargetId = null;
    tug.tetherCooldown = 0.8;
    soundManager.playTetherBreak();

    // Snap recoil impulse on cargo
    const snapDirX = cargo.position.x - tug.position.x;
    const snapDirZ = cargo.position.z - tug.position.z;
    const snapLen = Math.hypot(snapDirX, snapDirZ) || 1;
    cargo.velocity.x += (snapDirX / snapLen) * 3.5;
    cargo.velocity.z += (snapDirZ / snapLen) * 3.5;

    // Particles
    for (let i = 0; i < 8; i++) {
      this.spawnSpark(cargo.position, tug.isPlayer ? '#22d3ee' : '#f97316');
    }
  }

  public releaseTether(tug: TugRuntime, reason = 'manual') {
    if (tug.tetherTargetId) {
      const cargo = this.cargos.find((c) => c.id === tug.tetherTargetId);
      if (cargo) {
        if (tug.isPlayer) cargo.tetheredByPlayer = false;
        else cargo.tetheredByAI = false;
      }
      tug.tetherTargetId = null;
      tug.tetherCooldown = 0.4;
      if (tug.isPlayer && reason === 'manual') {
        this.addMessage('Tether Released', 'info');
      }
    }
  }

  // --- Central Arena Drift Hazard (subtle rotational current) ---
  private applyCentralDrift(dt: number) {
    const hazardRadius = 7.5;
    const driftStrength = 1.35;

    for (const cargo of this.cargos) {
      if (!cargo.active || cargo.scoringState) continue;
      const r = Math.hypot(cargo.position.x, cargo.position.z);
      if (r < hazardRadius && r > 0.5) {
        // Tangential velocity (swirling)
        const tangX = -cargo.position.z / r;
        const tangZ = cargo.position.x / r;
        cargo.velocity.x += tangX * driftStrength * dt;
        cargo.velocity.z += tangZ * driftStrength * dt;
      }
    }
  }

  // --- Cargo Physics Update ---
  private updateCargos(dt: number) {
    for (let i = this.cargos.length - 1; i >= 0; i--) {
      const cargo = this.cargos[i];
      if (!cargo.active) continue;

      // Handle scoring animation
      if (cargo.scoringState) {
        cargo.scoreAnimTime = (cargo.scoreAnimTime || 0) + dt;
        // Suck towards crusher center
        const targetX = cargo.scoringState === 'scoringPlayer' ? -23 : 23;
        cargo.position.x += (targetX - cargo.position.x) * dt * 4.5;
        cargo.position.z *= Math.max(0, 1 - dt * 3.5);
        cargo.velocity.x = 0;
        cargo.velocity.z = 0;

        if (cargo.scoreAnimTime > 0.45) {
          cargo.active = false;
          this.cargos.splice(i, 1);
        }
        continue;
      }

      // Drag
      const dragFactor = Math.max(0, 1 - cargo.drag * dt);
      cargo.velocity.x *= dragFactor;
      cargo.velocity.z *= dragFactor;

      // Move
      cargo.position.x += cargo.velocity.x * dt;
      cargo.position.z += cargo.velocity.z * dt;

      // Spin
      cargo.rotation += cargo.rotationSpeed * dt;

      // Wall bounce
      this.clampCargoToArenaBounds(cargo);
    }
  }

  // --- Collision Detection & Resolution ---
  private resolveCollisions() {
    // 1. Tug vs Tug
    this.checkTugVsTug();

    // 2. Tug vs Cargo
    const tugs = [this.player, this.ai];
    for (const tug of tugs) {
      for (const cargo of this.cargos) {
        if (!cargo.active || cargo.scoringState) continue;
        this.checkTugVsCargo(tug, cargo);
      }
    }

    // 3. Cargo vs Cargo
    for (let i = 0; i < this.cargos.length; i++) {
      for (let j = i + 1; j < this.cargos.length; j++) {
        const c1 = this.cargos[i];
        const c2 = this.cargos[j];
        if (!c1.active || !c2.active || c1.scoringState || c2.scoringState) continue;
        this.checkCargoVsCargo(c1, c2);
      }
    }
  }

  private checkTugVsTug() {
    const dx = this.ai.position.x - this.player.position.x;
    const dz = this.ai.position.z - this.player.position.z;
    const dist = Math.hypot(dx, dz);
    const minDist = TUG_TUNING.radius * 2;

    if (dist < minDist && dist > 0.001) {
      // Overlap separation
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = minDist - dist;
      this.player.position.x -= nx * overlap * 0.5;
      this.player.position.z -= nz * overlap * 0.5;
      this.ai.position.x += nx * overlap * 0.5;
      this.ai.position.z += nz * overlap * 0.5;

      // Relative velocity along normal
      const relVx = this.player.velocity.x - this.ai.velocity.x;
      const relVz = this.player.velocity.z - this.ai.velocity.z;
      const relImpactSpeed = relVx * nx + relVz * nz;

      if (relImpactSpeed > 0) {
        // Boost multiplier
        let impactPower = relImpactSpeed;
        if (this.player.boostActiveTime > 0) impactPower *= BOOST_TUNING.impactMultiplier;
        if (this.ai.boostActiveTime > 0) impactPower *= BOOST_TUNING.impactMultiplier;

        const impulse = (impactPower * 1.4);
        this.player.velocity.x -= nx * impulse * 0.5;
        this.player.velocity.z -= nz * impulse * 0.5;
        this.ai.velocity.x += nx * impulse * 0.5;
        this.ai.velocity.z += nz * impulse * 0.5;

        // Feedback based on impact power
        if (impactPower > 7.5) {
          soundManager.playHeavyCollision();
          this.addCameraTrauma(0.42);

          // Stagger non-boosting or slower tug
          if (this.player.boostActiveTime > 0 && this.ai.boostActiveTime <= 0) {
            this.ai.staggerTime = TUG_TUNING.staggerDuration;
            this.player.stats.hardHits++;
            this.addMessage('RAM IMPACT! Rival Staggered!', 'stagger');
          } else if (this.ai.boostActiveTime > 0 && this.player.boostActiveTime <= 0) {
            this.player.staggerTime = TUG_TUNING.staggerDuration;
            this.ai.stats.hardHits++;
            this.addMessage('WARNING! You were Rammed & Staggered!', 'warning');
          } else {
            // Both staggered on colossal head-on
            this.player.staggerTime = TUG_TUNING.staggerDuration * 0.7;
            this.ai.staggerTime = TUG_TUNING.staggerDuration * 0.7;
            this.addMessage('HEAD-ON CLASH! Dual Stagger!', 'stagger');
          }

          // Spawn heavy sparks
          const midX = (this.player.position.x + this.ai.position.x) * 0.5;
          const midZ = (this.player.position.z + this.ai.position.z) * 0.5;
          for (let k = 0; k < 12; k++) {
            this.spawnSpark({ x: midX, y: 0, z: midZ }, '#f97316');
          }
        } else {
          soundManager.playSoftCollision();
          this.addCameraTrauma(0.12);
        }
      }
    }
  }

  private checkTugVsCargo(tug: TugRuntime, cargo: CargoRuntime) {
    const dx = cargo.position.x - tug.position.x;
    const dz = cargo.position.z - tug.position.z;
    const dist = Math.hypot(dx, dz);
    const minDist = TUG_TUNING.radius + cargo.radius;

    if (dist < minDist && dist > 0.001) {
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = minDist - dist;

      cargo.position.x += nx * overlap * 0.7;
      cargo.position.z += nz * overlap * 0.7;
      tug.position.x -= nx * overlap * 0.3;
      tug.position.z -= nz * overlap * 0.3;

      const relVx = tug.velocity.x - cargo.velocity.x;
      const relVz = tug.velocity.z - cargo.velocity.z;
      const relSpeed = relVx * nx + relVz * nz;

      if (relSpeed > 0) {
        let impactPower = relSpeed;
        if (tug.boostActiveTime > 0) {
          impactPower *= BOOST_TUNING.impactMultiplier;
        }

        const impulse = (impactPower * 1.5) / cargo.mass;
        cargo.velocity.x += nx * impulse;
        cargo.velocity.z += nz * impulse;
        tug.velocity.x -= nx * impactPower * 0.25;
        tug.velocity.z -= nz * impactPower * 0.25;

        // Check if ramming rival's cargo breaks their tether!
        if (impactPower > TETHER_TUNING.breakImpactSpeed) {
          soundManager.playHeavyCollision();
          this.addCameraTrauma(0.3);

          if (tug.isPlayer && cargo.tetheredByAI) {
            // Player rammed AI's cargo, breaking AI's tether!
            this.breakTether(this.ai, cargo, 'Cargo Rammed');
            this.player.stats.steals++;
            this.addMessage('CARGO INTERCEPT! Broke Rival Tether!', 'steal');
          } else if (!tug.isPlayer && cargo.tetheredByPlayer) {
            // AI rammed Player's cargo!
            this.breakTether(this.player, cargo, 'Enemy Rammed Cargo');
            this.ai.stats.steals++;
            this.addMessage('WARNING! Rival Rammed Your Cargo Loose!', 'warning');
          }
        } else if (impactPower > 3.0) {
          soundManager.playSoftCollision();
        }
      }
    }
  }

  private checkCargoVsCargo(c1: CargoRuntime, c2: CargoRuntime) {
    const dx = c2.position.x - c1.position.x;
    const dz = c2.position.z - c1.position.z;
    const dist = Math.hypot(dx, dz);
    const minDist = c1.radius + c2.radius;

    if (dist < minDist && dist > 0.001) {
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = minDist - dist;

      c1.position.x -= nx * overlap * 0.5;
      c1.position.z -= nz * overlap * 0.5;
      c2.position.x += nx * overlap * 0.5;
      c2.position.z += nz * overlap * 0.5;

      const relVx = c1.velocity.x - c2.velocity.x;
      const relVz = c1.velocity.z - c2.velocity.z;
      const relSpeed = relVx * nx + relVz * nz;

      if (relSpeed > 0) {
        const totalMass = c1.mass + c2.mass;
        const impulse = relSpeed * 1.2;

        c1.velocity.x -= (nx * impulse * c2.mass) / totalMass;
        c1.velocity.z -= (nz * impulse * c2.mass) / totalMass;
        c2.velocity.x += (nx * impulse * c1.mass) / totalMass;
        c2.velocity.z += (nz * impulse * c1.mass) / totalMass;

        if (relSpeed > 4.0) {
          this.spawnSpark(c1.position, '#cbd5e1');
        }
      }
    }
  }

  // --- Arena Boundary & Wall Collisions ---
  private clampToArenaBounds(tug: TugRuntime, radius: number) {
    const halfW = ARENA_TUNING.width / 2;
    const halfL = ARENA_TUNING.length / 2;
    const bayHalfZ = ARENA_TUNING.bayWidth / 2;

    // Top / Bottom walls (Z boundaries)
    if (tug.position.z > halfL - radius) {
      tug.position.z = halfL - radius;
      tug.velocity.z *= -0.4;
    } else if (tug.position.z < -halfL + radius) {
      tug.position.z = -halfL + radius;
      tug.velocity.z *= -0.4;
    }

    // Left wall (Player side West, X = -halfW)
    if (tug.position.x < -halfW + radius) {
      // Check if inside bay gate opening
      if (Math.abs(tug.position.z) <= bayHalfZ) {
        // Stop tug from going too deep into crusher
        if (tug.position.x < -halfW - 2.0 + radius) {
          tug.position.x = -halfW - 2.0 + radius;
          tug.velocity.x *= -0.2;
        }
      } else {
        tug.position.x = -halfW + radius;
        tug.velocity.x *= -0.4;
      }
    }

    // Right wall (AI side East, X = halfW)
    if (tug.position.x > halfW - radius) {
      if (Math.abs(tug.position.z) <= bayHalfZ) {
        if (tug.position.x > halfW + 2.0 - radius) {
          tug.position.x = halfW + 2.0 - radius;
          tug.velocity.x *= -0.2;
        }
      } else {
        tug.position.x = halfW - radius;
        tug.velocity.x *= -0.4;
      }
    }
  }

  private clampCargoToArenaBounds(cargo: CargoRuntime) {
    const halfW = ARENA_TUNING.width / 2;
    const halfL = ARENA_TUNING.length / 2;
    const bayHalfZ = ARENA_TUNING.bayWidth / 2;

    if (cargo.position.z > halfL - cargo.radius) {
      cargo.position.z = halfL - cargo.radius;
      cargo.velocity.z *= -0.65;
    } else if (cargo.position.z < -halfL + cargo.radius) {
      cargo.position.z = -halfL + cargo.radius;
      cargo.velocity.z *= -0.65;
    }

    // Check West wall (Player bay opening)
    if (cargo.position.x < -halfW + cargo.radius) {
      if (Math.abs(cargo.position.z) > bayHalfZ) {
        // Hit solid outer wall
        cargo.position.x = -halfW + cargo.radius;
        cargo.velocity.x *= -0.65;
      }
    }

    // Check East wall (AI bay opening)
    if (cargo.position.x > halfW - cargo.radius) {
      if (Math.abs(cargo.position.z) > bayHalfZ) {
        cargo.position.x = halfW - cargo.radius;
        cargo.velocity.x *= -0.65;
      }
    }
  }

  // --- Scoring Bays System ---
  private checkScoringBays() {
    const bayHalfZ = ARENA_TUNING.bayWidth / 2;
    const triggerX = ARENA_TUNING.bayTriggerXOffset;

    for (const cargo of this.cargos) {
      if (!cargo.active || cargo.scoringState) continue;

      // Player Bay (West, X <= -triggerX)
      if (cargo.position.x <= -triggerX && Math.abs(cargo.position.z) <= bayHalfZ) {
        this.scoreCargo(cargo, true);
        break;
      }

      // AI Bay (East, X >= triggerX)
      if (cargo.position.x >= triggerX && Math.abs(cargo.position.z) <= bayHalfZ) {
        this.scoreCargo(cargo, false);
        break;
      }
    }
  }

  private scoreCargo(cargo: CargoRuntime, isPlayerBay: boolean) {
    cargo.scoringState = isPlayerBay ? 'scoringPlayer' : 'scoringAI';
    cargo.scoreAnimTime = 0;

    // Release any tethers attached to this cargo
    if (this.player.tetherTargetId === cargo.id) {
      this.releaseTether(this.player, 'scored');
    }
    if (this.ai.tetherTargetId === cargo.id) {
      this.releaseTether(this.ai, 'scored');
    }

    const points = cargo.value;
    const scoringTug = isPlayerBay ? this.player : this.ai;
    scoringTug.score += points;
    scoringTug.stats.cargoScored++;
    scoringTug.stats.pointsScored += points;

    // Audio & Feedback
    soundManager.playCargoScore(isPlayerBay, points);
    this.addCameraTrauma(0.5);

    const cargoName = CARGO_TUNING[cargo.type].name;
    const scorerLabel = isPlayerBay ? 'PLAYER' : 'RIVAL AI';
    const messageType = isPlayerBay ? 'score' : 'warning';
    this.addMessage(`${scorerLabel} CRUSHED ${cargoName}! (+${points} PTS)`, messageType);

    // Spawn massive score shockwave explosion
    const bayColor = isPlayerBay ? '#06b6d4' : '#f97316';
    for (let k = 0; k < 25; k++) {
      this.spawnSpark(cargo.position, bayColor, 18, 0.8);
    }

    // Check win condition
    if (this.isSuddenDeath) {
      this.finishMatch();
      return;
    }

    if (this.player.score >= MATCH_TUNING.scoreTarget || this.ai.score >= MATCH_TUNING.scoreTarget) {
      this.finishMatch();
    }
  }

  private finishMatch() {
    if (this.player.score > this.ai.score) {
      this.phase = 'victory';
      soundManager.playVictory();
      this.addMessage('VICTORY! DERBY CHAMPION!', 'score');
    } else {
      this.phase = 'defeat';
      soundManager.playDefeat();
      this.addMessage('DEFEAT! Rival Claimed the Scrapyard!', 'warning');
    }
  }

  // --- Cargo Spawner ---
  private updateCargoSpawner(dt: number) {
    if (this.cargos.length >= MATCH_TUNING.maxActiveCargo) return;

    this.spawnCooldown -= dt;
    if (this.spawnCooldown <= 0) {
      this.spawnCooldown = MATCH_TUNING.cargoSpawnInterval;

      // Count active heavy cores
      const heavyCoreCount = this.cargos.filter((c) => c.type === 'heavyCore' && c.active).length;

      // Weighted random selection
      const rand = Math.random();
      let selectedType: CargoType = 'lightScrap';
      if (rand < CARGO_SPAWN_WEIGHTS.lightScrap) {
        selectedType = 'lightScrap';
      } else if (rand < CARGO_SPAWN_WEIGHTS.lightScrap + CARGO_SPAWN_WEIGHTS.goldCell) {
        selectedType = 'goldCell';
      } else {
        selectedType = heavyCoreCount < MATCH_TUNING.maxHeavyCoresActive ? 'heavyCore' : 'goldCell';
      }

      // Pick spawn position in central zone without overlapping existing cargo
      let spawnX = 0;
      let spawnZ = 0;
      let valid = false;
      for (let attempt = 0; attempt < 8; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * ARENA_TUNING.centralSpawnRadius;
        spawnX = Math.cos(angle) * radius;
        spawnZ = Math.sin(angle) * (radius * 0.75); // slightly oval

        // Check distance to other cargo
        const tooClose = this.cargos.some((c) => Math.hypot(c.position.x - spawnX, c.position.z - spawnZ) < 2.0);
        if (!tooClose) {
          valid = true;
          break;
        }
      }

      if (valid) {
        this.spawnCargo(selectedType, spawnX, spawnZ);
      }
    }
  }

  private spawnCargo(type: CargoType, x: number, z: number) {
    const stats = CARGO_TUNING[type];
    const newCargo: CargoRuntime = {
      id: `cargo-${type}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type,
      position: { x, y: 0, z },
      velocity: { x: (Math.random() - 0.5) * 1.5, y: 0, z: (Math.random() - 0.5) * 1.5 },
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 1.2,
      mass: stats.mass,
      radius: stats.radius,
      drag: stats.drag,
      value: stats.value,
      active: true,
      tetheredByPlayer: false,
      tetheredByAI: false,
    };
    this.cargos.push(newCargo);
    soundManager.playCargoSpawn();

    // Spawn glow ring
    for (let i = 0; i < 8; i++) {
      this.spawnSpark({ x, y: 0, z }, stats.glowColor, 8, 0.4);
    }
  }

  // --- Targeting / Tether Cone Detection ---
  public findTetherCandidate(tug: TugRuntime): CargoRuntime | null {
    let closestCandidate: CargoRuntime | null = null;
    let minDistance = TETHER_TUNING.fireRange;

    for (const cargo of this.cargos) {
      if (!cargo.active || cargo.scoringState) continue;

      const dx = cargo.position.x - tug.position.x;
      const dz = cargo.position.z - tug.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= TETHER_TUNING.fireRange) {
        // Angle check
        const targetAngle = Math.atan2(-dz, dx);
        const angleDiff = Math.abs(this.getAngleDiff(targetAngle, tug.heading));
        const arcRad = (TETHER_TUNING.fireArcDeg * Math.PI) / 180;

        if (angleDiff <= arcRad && dist < minDistance) {
          minDistance = dist;
          closestCandidate = cargo;
        }
      }
    }

    return closestCandidate;
  }

  // --- Particles & FX ---
  private spawnBoostTrail(tug: TugRuntime) {
    const backX = tug.position.x - Math.cos(tug.heading) * 1.0;
    const backZ = tug.position.z + Math.sin(tug.heading) * 1.0;
    const color = tug.isPlayer ? '#06b6d4' : '#f97316';
    for (let i = 0; i < 6; i++) {
      this.spawnSpark({ x: backX, y: 0, z: backZ }, color, 12, 0.35);
    }
  }

  private spawnSpark(pos: Vec3, color: string, speed = 8, life = 0.3) {
    const angle = Math.random() * Math.PI * 2;
    const spd = (Math.random() * 0.5 + 0.5) * speed;
    const p: ParticleEffect = {
      id: `p-${Math.random()}`,
      type: 'spark',
      position: { x: pos.x, y: 0.2, z: pos.z },
      velocity: { x: Math.cos(angle) * spd, y: Math.random() * 2, z: Math.sin(angle) * spd },
      color,
      size: Math.random() * 0.2 + 0.15,
      life,
      maxLife: life,
    };
    this.particles.push(p);
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.position.x += p.velocity.x * dt;
      p.position.y += p.velocity.y * dt;
      p.position.z += p.velocity.z * dt;
      p.velocity.y -= 9.8 * dt; // gravity
      if (p.position.y < 0) {
        p.position.y = 0;
        p.velocity.y *= -0.3;
      }
    }
    // Cap particles
    if (this.particles.length > 80) {
      this.particles.splice(0, this.particles.length - 80);
    }
  }

  // --- Snapshot for UI HUD ---
  public getHUDState(): HUDState {
    const candidate = this.findTetherCandidate(this.player);

    let contestedCargoId: string | null = null;
    if (this.player.tetherTargetId && this.ai.tetherTargetId === this.player.tetherTargetId) {
      contestedCargoId = this.player.tetherTargetId;
    }

    const boostCooldownPct = Math.max(0, this.player.boostCooldown / BOOST_TUNING.cooldown);

    return {
      matchPhase: this.phase,
      countdownValue: Math.ceil(this.countdownTimer),
      playerScore: this.player.score,
      aiScore: this.ai.score,
      scoreTarget: MATCH_TUNING.scoreTarget,
      timeRemaining: Math.ceil(this.matchTimer),
      isSuddenDeath: this.isSuddenDeath,
      playerBoostReady: this.player.boostCooldown <= 0 && this.player.staggerTime <= 0,
      playerBoostCooldownPct: boostCooldownPct,
      playerIsBoosting: this.player.boostActiveTime > 0,
      playerIsStaggered: this.player.staggerTime > 0,
      playerTetherActive: this.player.tetherTargetId !== null,
      playerTetherStrain: this.getPlayerTetherStrain(),
      playerTargetedCargo: candidate ? candidate.type : null,
      contestedCargoId,
      recentMessages: this.recentMessages,
      stats: {
        playerCargoScored: this.player.stats.cargoScored,
        aiCargoScored: this.ai.stats.cargoScored,
        steals: this.player.stats.steals,
        hardHits: this.player.stats.hardHits,
        tetherBreaks: this.player.stats.tethersBroken,
      },
    };
  }

  public getPlayerTetherStrain(): number {
    if (!this.player.tetherTargetId) return 0;
    const cargo = this.cargos.find((c) => c.id === this.player.tetherTargetId);
    if (!cargo) return 0;
    const dist = Math.hypot(cargo.position.x - this.player.position.x, cargo.position.z - this.player.position.z);
    return Math.min(1.0, Math.max(0, (dist - TETHER_TUNING.restLength) / (TETHER_TUNING.breakDistance - TETHER_TUNING.restLength)));
  }
}
