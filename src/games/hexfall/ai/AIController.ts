import { DIFFICULTY_PRESETS } from '../config/tuning';
import { Difficulty, Vec3 } from '../types/game';
import { Mech } from '../simulation/Mech';
import { TileGrid } from '../simulation/TileGrid';
import { SafeTileScorer } from './SafeTileScorer';

export type AIBehaviorState =
  | 'seekSafeTile'
  | 'reposition'
  | 'baitCharge'
  | 'punishCooldown'
  | 'prepareCharge'
  | 'charge'
  | 'shieldBrace'
  | 'stompPressure'
  | 'avoidEdge'
  | 'recover';

export class AIController {
  public mech: Mech;
  public state: AIBehaviorState = 'reposition';
  public stateTime = 0;
  public targetMech: Mech | null = null;
  public targetTilePos: Vec3 | null = null;
  public reactionTimer = 0;
  public difficulty: Difficulty;
  public stuckTimer = 0;
  public lastPos: Vec3 = { x: 0, y: 0, z: 0 };
  public retreatTimer = 0;

  constructor(mech: Mech, difficulty: Difficulty = 'normal') {
    this.mech = mech;
    this.difficulty = difficulty;
    this.reactionTimer = Math.random() * 0.3;
  }

  public update(
    dt: number,
    allMechs: Mech[],
    grid: TileGrid,
    triggerStompCallback?: (m: Mech) => void
  ): { moveX: number; moveZ: number } {
    if (this.mech.data.eliminated || this.mech.data.state === 'falling') {
      return { moveX: 0, moveZ: 0 };
    }

    this.stateTime += dt;
    this.reactionTimer -= dt;

    // CRIT-01: Decrement retreat timer by dt
    if (this.retreatTimer > 0) {
      this.retreatTimer = Math.max(0, this.retreatTimer - dt);
    }

    // Watchdog for getting stuck
    const movedDist = Math.hypot(
      this.mech.data.position.x - this.lastPos.x,
      this.mech.data.position.z - this.lastPos.z
    );
    if (movedDist < 0.1) {
      this.stuckTimer += dt;
      if (this.stuckTimer > 1.2) {
        this.retreatTimer = 0.5;
        this.stuckTimer = 0;
        this.state = 'seekSafeTile';
        this.targetTilePos = null;
      }
    } else {
      this.stuckTimer = 0;
    }
    this.lastPos = { ...this.mech.data.position };

    // Select primary target
    this.targetMech = this.selectTarget(allMechs);

    // Periodic decision cycle
    if (this.reactionTimer <= 0) {
      const preset = DIFFICULTY_PRESETS[this.difficulty];
      this.reactionTimer = preset.reactionTime + (Math.random() - 0.5) * 0.1;
      this.evaluateState(allMechs, grid, preset, triggerStompCallback);
    }

    return this.executeMovement(grid);
  }

  private selectTarget(allMechs: Mech[]): Mech | null {
    // Prefer player if alive, or nearest rival
    const player = allMechs.find(m => m.data.isPlayer && !m.data.eliminated && m.data.state !== 'falling');
    if (player) return player;

    let nearest: Mech | null = null;
    let minDist = 999;
    for (const other of allMechs) {
      if (other === this.mech || other.data.eliminated || other.data.state === 'falling') continue;
      const d = Math.hypot(
        other.data.position.x - this.mech.data.position.x,
        other.data.position.z - this.mech.data.position.z
      );
      if (d < minDist) {
        minDist = d;
        nearest = other;
      }
    }
    return nearest;
  }

  private evaluateState(
    allMechs: Mech[],
    grid: TileGrid,
    preset: typeof DIFFICULTY_PRESETS['normal'],
    triggerStompCallback?: (m: Mech) => void
  ) {
    const currentTile = grid.getTileAtWorld(this.mech.data.position);
    const selfPos = this.mech.data.position;

    // 1. Critical Danger Check: Current tile is cracked or about to collapse
    if (!currentTile || currentTile.state === 'cracked' || currentTile.state === 'falling') {
      this.state = 'seekSafeTile';
      const enemyPositions = allMechs
        .filter(m => m !== this.mech && !m.data.eliminated)
        .map(m => ({ x: m.data.position.x, z: m.data.position.z }));
      const safe = SafeTileScorer.findBestSafeTile(selfPos, grid, enemyPositions);
      if (safe) {
        this.targetTilePos = { ...safe.worldPosition };
      }
      return;
    }

    // 2. Incoming Charge Detection -> Kinetic Shield parry reaction!
    if (this.targetMech && this.targetMech.data.state === 'charging') {
      const dx = selfPos.x - this.targetMech.data.position.x;
      const dz = selfPos.z - this.targetMech.data.position.z;
      const dist = Math.hypot(dx, dz);

      // Check if target is facing us
      if (dist < 6.0 && dist > 0.5) {
        const chargingDir = this.targetMech.data.chargeDirection;
        if (chargingDir) {
          const dot = (dx / dist) * chargingDir.x + (dz / dist) * chargingDir.z;
          if (dot > 0.7) {
            // Charging at us!
            if (Math.random() < preset.shieldChance) {
              if (this.mech.triggerShield()) {
                this.state = 'shieldBrace';
                return;
              }
            }
          }
        }
      }
    }

    // 3. Stomp Opportunity
    if (this.targetMech && this.mech.data.abilities.stomp.cooldownRemaining <= 0) {
      const dist = Math.hypot(
        this.targetMech.data.position.x - selfPos.x,
        this.targetMech.data.position.z - selfPos.z
      );
      if (dist <= 3.2) {
        // Only stomp if we have safe ground or to accelerate target's fall
        const targetTile = grid.getTileAtWorld(this.targetMech.data.position);
        if (targetTile && (targetTile.state === 'intact' || targetTile.state === 'cracked')) {
          if (this.mech.triggerStomp()) {
            this.state = 'stompPressure';
            triggerStompCallback?.(this.mech);
            return;
          }
        }
      }
    }

    // 4. Offensive Charge Opportunity
    if (this.targetMech && this.mech.data.abilities.charge.cooldownRemaining <= 0 && this.mech.data.state === 'active') {
      const dx = this.targetMech.data.position.x - selfPos.x;
      const dz = this.targetMech.data.position.z - selfPos.z;
      const dist = Math.hypot(dx, dz);

      const targetIsVulnerable =
        this.targetMech.data.state === 'recovering' ||
        this.targetMech.data.state === 'staggered' ||
        this.targetMech.data.abilities.charge.cooldownRemaining > 1.5;

      // MED-03: Dynamic edge check relative to outermost intact ring
      const targetRing = TileGrid.hexDistance(TileGrid.worldToAxial(this.targetMech.data.position));
      const outermost = grid.getOutermostIntactRing();
      const nearEdge = targetRing >= Math.max(2, outermost - 1);

      if ((nearEdge || targetIsVulnerable) && dist < 10.0 && dist > 1.8) {
        if (Math.random() > preset.mistakeChance) {
          const dirX = dx / dist;
          const dirZ = dz / dist;

          // HIGH-04: Lookahead trajectory simulation: verify ground exists along entire dash
          const chargeDist = 6.72; // dashSpeed (21) * dashDuration (0.32)
          let chargePathSafe = true;
          for (const s of [2.2, 4.4, 6.72]) {
            const checkX = selfPos.x + dirX * s;
            const checkZ = selfPos.z + dirZ * s;
            const checkTile = grid.getTileAtWorld({ x: checkX, z: checkZ });
            if (!checkTile || checkTile.state === 'gone' || checkTile.state === 'falling') {
              chargePathSafe = false;
              break;
            }
          }

          if (!chargePathSafe) {
            // Abort suicidal charge off cliffs! Reposition instead
            this.state = 'reposition';
            return;
          }

          // Line up charge!
          this.mech.data.facing = Math.atan2(dirX, dirZ);
          this.mech.data.targetFacing = this.mech.data.facing;
          if (this.mech.triggerCharge({ x: dirX, z: dirZ })) {
            this.state = 'charge';
            return;
          }
        }
      }
    }

    // 5. Default Navigation: Reposition or Bait
    if (this.targetMech) {
      const dist = Math.hypot(
        this.targetMech.data.position.x - selfPos.x,
        this.targetMech.data.position.z - selfPos.z
      );

      if (dist > 7.0) {
        this.state = 'reposition';
        this.targetTilePos = { ...this.targetMech.data.position };
      } else if (dist < 3.2) {
        // Maintain sumo standoff distance
        this.state = 'baitCharge';
        // Circle around target
        const perpX = -(this.targetMech.data.position.z - selfPos.z);
        const perpZ = (this.targetMech.data.position.x - selfPos.x);
        this.targetTilePos = {
          x: selfPos.x + perpX * 0.8,
          y: 0,
          z: selfPos.z + perpZ * 0.8,
        };
      } else {
        this.state = 'reposition';
        this.targetTilePos = { ...this.targetMech.data.position };
      }
    } else {
      this.state = 'seekSafeTile';
      const safe = SafeTileScorer.findBestSafeTile(selfPos, grid, []);
      if (safe) this.targetTilePos = { ...safe.worldPosition };
    }
  }

  private executeMovement(grid: TileGrid): { moveX: number; moveZ: number } {
    if (this.retreatTimer > 0) {
      // Reverse briefly
      return {
        moveX: -Math.sin(this.mech.data.facing),
        moveZ: -Math.cos(this.mech.data.facing),
      };
    }

    if (!this.targetTilePos) {
      return { moveX: 0, moveZ: 0 };
    }

    const dx = this.targetTilePos.x - this.mech.data.position.x;
    const dz = this.targetTilePos.z - this.mech.data.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.3) {
      return { moveX: 0, moveZ: 0 };
    }

    let moveX = dx / dist;
    let moveZ = dz / dist;

    // Safety raycast check ahead
    const lookAheadDist = 2.4;
    const lookAheadPos = {
      x: this.mech.data.position.x + moveX * lookAheadDist,
      z: this.mech.data.position.z + moveZ * lookAheadDist,
    };
    const aheadTile = grid.getTileAtWorld(lookAheadPos);

    if (!aheadTile || aheadTile.state === 'gone' || aheadTile.state === 'falling') {
      // MED-04: Test both left and right perpendicular vectors
      const leftX = -moveZ;
      const leftZ = moveX;
      const rightX = moveZ;
      const rightZ = -moveX;

      const leftTile = grid.getTileAtWorld({
        x: this.mech.data.position.x + leftX * lookAheadDist,
        z: this.mech.data.position.z + leftZ * lookAheadDist,
      });
      const rightTile = grid.getTileAtWorld({
        x: this.mech.data.position.x + rightX * lookAheadDist,
        z: this.mech.data.position.z + rightZ * lookAheadDist,
      });

      const leftSafe = leftTile && (leftTile.state === 'intact' || leftTile.state === 'cracked');
      const rightSafe = rightTile && (rightTile.state === 'intact' || rightTile.state === 'cracked');

      if (leftSafe && !rightSafe) {
        moveX = leftX;
        moveZ = leftZ;
      } else if (rightSafe && !leftSafe) {
        moveX = rightX;
        moveZ = rightZ;
      } else if (leftSafe && rightSafe) {
        // Both safe: veer toward center
        const dLeft = Math.hypot(this.mech.data.position.x + leftX, this.mech.data.position.z + leftZ);
        const dRight = Math.hypot(this.mech.data.position.x + rightX, this.mech.data.position.z + rightZ);
        if (dLeft <= dRight) {
          moveX = leftX;
          moveZ = leftZ;
        } else {
          moveX = rightX;
          moveZ = rightZ;
        }
      } else {
        // Neither side safe: reverse away from edge
        moveX = -moveX;
        moveZ = -moveZ;
      }
    }

    return { moveX, moveZ };
  }
}
