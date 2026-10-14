import { ArenaLayout, HUDSnapshot, ProjectileRuntime, VisualEffect } from '../../types/game';
import { Ship } from './Ship';
import { AIController } from '../ai/AIController';
import { PLAYER_SHIP_PRESETS } from '../../data/shipPresets';
import { ENEMY_CAPTAINS } from '../../data/enemyCaptains';
import { ARENAS, MAIN_ARENA } from '../../data/arenaLayout';
import { ProjectileSystem } from './Projectile';
import { DamageSystem } from './DamageSystem';
import { CollisionSystem } from './CollisionSystem';
import { LineOfSightSystem } from './LineOfSight';
import { audioSystem } from './AudioSystem';
import { ControlState } from '../input/InputManager';
import {
  getRelativeBearingDeg,
  isBearingInArc,
  normalizeDeg360,
  radToDeg,
  v3Dist,
  v3DistXZ,
} from '../../utils/math';

export class BattleSimulation {
  public arena: ArenaLayout = MAIN_ARENA;
  public playerShip: Ship;
  public enemyShip: Ship;
  public aiController: AIController;

  public projectiles: ProjectileRuntime[] = [];
  public effects: VisualEffect[] = [];

  // Match statistics
  public stats = {
    shotsFired: 0,
    shotsHit: 0,
    harpoonsHit: 0,
    damageDealt: 0,
    damageTaken: 0,
    rammingHits: 0,
    battleTime: 0,
  };

  // Feedback flags for HUD
  public recentHitOnEnemy = false;
  public recentHitOnPlayer = false;
  private hitEnemyTimer = 0;
  private hitPlayerTimer = 0;

  // Visual juice: camera trauma shake & time dilation
  public cameraTrauma = 0;
  public timeDilation = 1.0;
  private timeDilationTimer = 0;

  // Active tether visual line
  public tetherLine: { source: { x: number; y: number; z: number }; target: { x: number; y: number; z: number } } | null = null;

  public matchEnded = false;
  public result: 'victory' | 'defeat' | null = null;

  constructor(playerPresetId: string, enemyCaptainId: string, arenaId?: string) {
    const playerConfig =
      PLAYER_SHIP_PRESETS.find((p) => p.id === playerPresetId) || PLAYER_SHIP_PRESETS[0];
    const enemyCaptain =
      ENEMY_CAPTAINS.find((c) => c.id === enemyCaptainId) || ENEMY_CAPTAINS[0];
    const arenaConfig =
      ARENAS.find((a) => a.id === arenaId) || MAIN_ARENA;

    this.arena = arenaConfig;

    // Spawn player in South waters heading North (yaw = 0)
    this.playerShip = new Ship(
      'player',
      'player',
      playerConfig,
      { x: 0, y: 38, z: 170 },
      0
    );

    // Spawn enemy in North waters heading South (yaw = Math.PI)
    this.enemyShip = new Ship(
      'enemy',
      'enemy',
      enemyCaptain.shipConfig,
      { x: 35, y: 48, z: -180 },
      Math.PI
    );

    this.aiController = new AIController(this.enemyShip, enemyCaptain);
  }

  public step(dt: number, controls: ControlState): HUDSnapshot {
    if (!this.matchEnded) {
      this.stats.battleTime += dt;
    }

    // Time dilation management (e.g. dramatic slowdown on flagship destruction)
    if (this.timeDilationTimer > 0) {
      this.timeDilationTimer -= dt;
      if (this.timeDilationTimer <= 0) {
        this.timeDilation = 1.0;
      }
    }
    const effectiveDt = dt * this.timeDilation;

    // Decay 3D camera trauma
    this.cameraTrauma = Math.max(0, this.cameraTrauma - 1.2 * dt);

    // 1. Process Player Weapon Input
    this.processPlayerWeapons(controls);

    // 2. Update Dynamic Tether Anchors (BUG-AW-02: Target ship follows active moving shooter)
    if (this.playerShip.isTethered && this.enemyShip.alive) {
      this.playerShip.tetherPullPos = { ...this.enemyShip.position };
    }
    if (this.enemyShip.isTethered && this.playerShip.alive) {
      this.enemyShip.tetherPullPos = { ...this.playerShip.position };
    }

    // 3. Update Player Movement & Engine Sound
    this.playerShip.updateMovement(controls, effectiveDt);
    audioSystem.updateEngineSound(
      this.playerShip.throttle,
      this.playerShip.getSpeed() / this.playerShip.config.maxSpeed
    );

    // Update continuous ambient slipstream audio
    const speedNorm = this.playerShip.getSpeed() / this.playerShip.config.maxSpeed;
    const altNorm = Math.max(0, Math.min(1, (this.playerShip.position.y - 4) / 130));
    audioSystem.updateAtmosphereAmbience(speedNorm, altNorm);

    // 4. Update AI Captain
    const colliders = this.arena.islands.flatMap((i) => i.colliders);
    this.aiController.update(
      this.playerShip,
      colliders,
      this.arena.clouds,
      effectiveDt,
      (newProjs) => {
        this.projectiles.push(...newProjs);
        newProjs.forEach((p) => {
          this.effects.push({
            id: `fx_muzzle_${Date.now()}_${Math.random()}`,
            type: 'muzzle',
            position: { ...p.position },
            lifetime: 0,
            maxLifetime: 0.15,
            scale: 1.2,
            color: '#ef4444',
          });
        });
      }
    );

    // 5. Update Projectiles & Check Hits
    this.updateProjectiles(effectiveDt, colliders);

    // 6. Resolve Terrain Collisions for both ships
    CollisionSystem.resolveShipTerrainCollisions(this.playerShip, colliders);
    CollisionSystem.resolveShipTerrainCollisions(this.enemyShip, colliders);

    // 7. Resolve Ship vs Ship Ramming
    CollisionSystem.resolveShipShipCollision(this.playerShip, this.enemyShip, (dmgPlayer, dmgEnemy) => {
      this.stats.rammingHits += 1;
      this.stats.damageDealt += dmgEnemy;
      this.stats.damageTaken += dmgPlayer;
      this.cameraTrauma = Math.min(1.0, this.cameraTrauma + 0.65);
      this.effects.push({
        id: `fx_ram_${Date.now()}`,
        type: 'explosion',
        position: {
          x: (this.playerShip.position.x + this.enemyShip.position.x) / 2,
          y: (this.playerShip.position.y + this.enemyShip.position.y) / 2,
          z: (this.playerShip.position.z + this.enemyShip.position.z) / 2,
        },
        lifetime: 0,
        maxLifetime: 0.8,
        scale: 2.5,
      });
    });

    // 8. Update Tether Cable Line
    if (this.playerShip.isTethered) {
      this.tetherLine = {
        source: { ...this.enemyShip.position },
        target: { ...this.playerShip.position },
      };
    } else if (this.enemyShip.isTethered) {
      this.tetherLine = {
        source: { ...this.playerShip.position },
        target: { ...this.enemyShip.position },
      };
    } else {
      this.tetherLine = null;
    }

    // 9. Update Visual Effects
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.lifetime += dt;
      if (fx.lifetime >= fx.maxLifetime) {
        this.effects.splice(i, 1);
      }
    }

    // 10. Feedback timers
    if (this.hitEnemyTimer > 0) {
      this.hitEnemyTimer -= dt;
      this.recentHitOnEnemy = this.hitEnemyTimer > 0;
    }
    if (this.hitPlayerTimer > 0) {
      this.hitPlayerTimer -= dt;
      this.recentHitOnPlayer = this.hitPlayerTimer > 0;
    }

    // 11. Check Match Outcomes with Flagship Cinematic Juice
    if (!this.matchEnded) {
      if (!this.enemyShip.alive) {
        this.matchEnded = true;
        this.result = 'victory';
        this.timeDilation = 0.25;
        this.timeDilationTimer = 1.4;
        this.cameraTrauma = 1.0;
        audioSystem.playExplosion();
        audioSystem.playVictorySting();

        // Staggered hull breaches detonating along the sinking keel
        for (let k = 0; k < 5; k++) {
          this.effects.push({
            id: `fx_flagship_boom_${Date.now()}_${k}`,
            type: 'explosion',
            position: {
              x: this.enemyShip.position.x + (Math.random() - 0.5) * 6,
              y: this.enemyShip.position.y + (Math.random() - 0.5) * 3,
              z: this.enemyShip.position.z + (Math.random() - 0.5) * 8,
            },
            lifetime: -k * 0.18,
            maxLifetime: 0.85,
            scale: 3.2,
            color: '#f97316',
          });
        }
      } else if (!this.playerShip.alive) {
        this.matchEnded = true;
        this.result = 'defeat';
        this.cameraTrauma = 0.8;
        audioSystem.playExplosion();
        audioSystem.playDefeatSting();
      }
    }

    // 12. Compile HUD Snapshot
    return this.buildHUDSnapshot(colliders);
  }

  private processPlayerWeapons(controls: ControlState) {
    if (!this.playerShip.alive) return;

    // Port Broadside (Key J)
    if (controls.firePort) {
      const weapon = this.playerShip.weapons.find((w) => w.config.side === 'port');
      if (weapon && weapon.ready) {
        const projs = ProjectileSystem.spawnBroadsideVolley(this.playerShip, 'port', {
          projectileSpeed: weapon.config.projectileSpeed,
          damage: weapon.config.damage,
          spreadDeg: weapon.config.spreadDeg,
          shotsCount: weapon.config.shotsCount,
          color: '#fbbf24',
        });
        this.playerShip.applyRecoil('port', 3.6);
        this.cameraTrauma = Math.min(1.0, this.cameraTrauma + 0.28);
        weapon.cooldownRemaining = weapon.config.reloadTime;
        weapon.ready = false;
        this.projectiles.push(...projs);
        this.stats.shotsFired += weapon.config.shotsCount;
        audioSystem.playHeavyBroadside('port', true);

        projs.forEach((p) => {
          this.effects.push({
            id: `fx_muzzle_${Date.now()}_${Math.random()}`,
            type: 'muzzle',
            position: { ...p.position },
            lifetime: 0,
            maxLifetime: 0.15,
            scale: 1.2,
            color: '#fbbf24',
          });
        });
      }
    }

    // Starboard Broadside (Key K)
    if (controls.fireStarboard) {
      const weapon = this.playerShip.weapons.find((w) => w.config.side === 'starboard');
      if (weapon && weapon.ready) {
        const projs = ProjectileSystem.spawnBroadsideVolley(this.playerShip, 'starboard', {
          projectileSpeed: weapon.config.projectileSpeed,
          damage: weapon.config.damage,
          spreadDeg: weapon.config.spreadDeg,
          shotsCount: weapon.config.shotsCount,
          color: '#fbbf24',
        });
        this.playerShip.applyRecoil('starboard', 3.6);
        this.cameraTrauma = Math.min(1.0, this.cameraTrauma + 0.28);
        weapon.cooldownRemaining = weapon.config.reloadTime;
        weapon.ready = false;
        this.projectiles.push(...projs);
        this.stats.shotsFired += weapon.config.shotsCount;
        audioSystem.playHeavyBroadside('starboard', true);

        projs.forEach((p) => {
          this.effects.push({
            id: `fx_muzzle_${Date.now()}_${Math.random()}`,
            type: 'muzzle',
            position: { ...p.position },
            lifetime: 0,
            maxLifetime: 0.15,
            scale: 1.2,
            color: '#fbbf24',
          });
        });
      }
    }

    // Bow Harpoon (Key L or Space)
    if (controls.fireHarpoon) {
      const harpoon = this.playerShip.weapons.find((w) => w.config.type === 'harpoon');
      if (harpoon && harpoon.ready) {
        const proj = ProjectileSystem.spawnHarpoon(this.playerShip, {
          projectileSpeed: harpoon.config.projectileSpeed,
          damage: harpoon.config.damage,
          targetAltitude: this.enemyShip.position.y,
        });
        this.cameraTrauma = Math.min(1.0, this.cameraTrauma + 0.2);
        harpoon.cooldownRemaining = harpoon.config.reloadTime;
        harpoon.ready = false;
        this.projectiles.push(proj);
        this.stats.shotsFired += 1;
        audioSystem.playSteamWhistle();
        audioSystem.playHarpoonFire();

        this.effects.push({
          id: `fx_muzzle_harp_${Date.now()}`,
          type: 'muzzle',
          position: { ...proj.position },
          lifetime: 0,
          maxLifetime: 0.2,
          scale: 1.6,
          color: '#38bdf8',
        });
      }
    }
  }

  private updateProjectiles(dt: number, colliders: any[]) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const prevPos = { x: p.position.x, y: p.position.y, z: p.position.z };

      ProjectileSystem.updateProjectile(p, dt);

      if (!p.active) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Check collision with terrain
      if (CollisionSystem.isPointInTerrain(p.position, colliders)) {
        p.active = false;
        this.projectiles.splice(i, 1);
        this.effects.push({
          id: `fx_spark_${Date.now()}_${Math.random()}`,
          type: 'spark',
          position: { ...p.position },
          lifetime: 0,
          maxLifetime: 0.35,
          scale: 1.5,
          color: '#fef08a',
        });
        continue;
      }

      // Continuous collision test: Distance from target center to line segment [prevPos, p.position]
      const checkHit = (target: Ship, hitRadius: number) => {
        const segX = p.position.x - prevPos.x;
        const segY = p.position.y - prevPos.y;
        const segZ = p.position.z - prevPos.z;
        const segLenSq = segX * segX + segY * segY + segZ * segZ;

        let closestX = p.position.x;
        let closestY = p.position.y;
        let closestZ = p.position.z;

        if (segLenSq > 0.0001) {
          const toTargetX = target.position.x - prevPos.x;
          const toTargetY = target.position.y - prevPos.y;
          const toTargetZ = target.position.z - prevPos.z;
          const t = Math.max(0, Math.min(1, (toTargetX * segX + toTargetY * segY + toTargetZ * segZ) / segLenSq));
          closestX = prevPos.x + t * segX;
          closestY = prevPos.y + t * segY;
          closestZ = prevPos.z + t * segZ;
        }

        const dx = closestX - target.position.x;
        const dy = closestY - target.position.y;
        const dz = closestZ - target.position.z;
        const distSq = dx * dx + dy * dy + dz * dz;

        return {
          isHit: distSq <= hitRadius * hitRadius,
          hitPoint: { x: closestX, y: closestY, z: closestZ },
        };
      };

      // Check collision with Enemy Ship
      if (p.ownerId === 'player' && this.enemyShip.alive) {
        const hitRadius = this.enemyShip.radius + (p.isHarpoon ? 2.2 : 1.6);
        const { isHit, hitPoint } = checkHit(this.enemyShip, hitRadius);
        if (isHit) {
          p.active = false;
          this.projectiles.splice(i, 1);

          const { zone, multiplier, isEngineBay } = DamageSystem.calculateHitZone(this.enemyShip, hitPoint);
          const finalDamage = Math.round(p.damage * multiplier);
          this.enemyShip.takeDamage(finalDamage, isEngineBay);

          this.stats.shotsHit += 1;
          this.stats.damageDealt += finalDamage;
          this.recentHitOnEnemy = true;
          this.hitEnemyTimer = 0.35;
          this.cameraTrauma = Math.min(1.0, this.cameraTrauma + (isEngineBay ? 0.35 : 0.15));

          if (p.isHarpoon) {
            this.stats.harpoonsHit += 1;
            this.enemyShip.applyTether(
              'player',
              6.0,
              0.4,
              this.playerShip.position
            );
            audioSystem.playHarpoonHit();
          } else {
            audioSystem.playImpact(isEngineBay);
          }

          this.effects.push({
            id: `fx_hit_${Date.now()}_${Math.random()}`,
            type: isEngineBay ? 'explosion' : (p.isHarpoon ? 'spark' : 'explosion'),
            position: hitPoint,
            lifetime: 0,
            maxLifetime: isEngineBay ? 0.6 : 0.4,
            scale: isEngineBay ? 2.5 : (p.isHarpoon ? 2.0 : 1.8),
            color: isEngineBay ? '#f97316' : (p.isHarpoon ? '#38bdf8' : '#fbbf24'),
          });
          continue;
        }
      }

      // Check collision with Player Ship
      if (p.ownerId === 'enemy' && this.playerShip.alive) {
        const hitRadius = this.playerShip.radius + (p.isHarpoon ? 2.2 : 1.6);
        const { isHit, hitPoint } = checkHit(this.playerShip, hitRadius);
        if (isHit) {
          p.active = false;
          this.projectiles.splice(i, 1);

          const { zone, multiplier, isEngineBay } = DamageSystem.calculateHitZone(this.playerShip, hitPoint);
          const finalDamage = Math.round(p.damage * multiplier);
          this.playerShip.takeDamage(finalDamage, isEngineBay);

          this.stats.damageTaken += finalDamage;
          this.recentHitOnPlayer = true;
          this.hitPlayerTimer = 0.35;
          this.cameraTrauma = Math.min(1.0, this.cameraTrauma + (isEngineBay ? 0.65 : 0.45));

          if (p.isHarpoon) {
            this.playerShip.applyTether(
              'enemy',
              6.0,
              0.4,
              this.enemyShip.position
            );
            audioSystem.playHarpoonHit();
          } else {
            audioSystem.playImpact(isEngineBay);
          }

          this.effects.push({
            id: `fx_hit_player_${Date.now()}_${Math.random()}`,
            type: isEngineBay ? 'explosion' : 'spark',
            position: hitPoint,
            lifetime: 0,
            maxLifetime: isEngineBay ? 0.6 : 0.35,
            scale: 2.0,
            color: isEngineBay ? '#f97316' : '#f87171',
          });
          continue;
        }
      }
    }
  }

  private buildHUDSnapshot(colliders: any[]): HUDSnapshot {
    const p = this.playerShip;
    const e = this.enemyShip;

    const dist = v3Dist(p.position, e.position);
    const bearing = getRelativeBearingDeg(p.position, p.yaw, e.position);

    const portWeapon = p.weapons.find((w) => w.config.side === 'port');
    const stbdWeapon = p.weapons.find((w) => w.config.side === 'starboard');
    const harpoon = p.weapons.find((w) => w.config.type === 'harpoon');

    const enemyInPortArc = portWeapon ? isBearingInArc(bearing, portWeapon.config.arcStartDeg, portWeapon.config.arcEndDeg) && dist <= portWeapon.config.range : false;
    const enemyInStarboardArc = stbdWeapon ? isBearingInArc(bearing, stbdWeapon.config.arcStartDeg, stbdWeapon.config.arcEndDeg) && dist <= stbdWeapon.config.range : false;
    const enemyInHarpoonArc = harpoon ? isBearingInArc(bearing, harpoon.config.arcStartDeg, harpoon.config.arcEndDeg) && dist <= harpoon.config.range : false;

    const hasLOS = LineOfSightSystem.hasLineOfSight(p.position, e.position, colliders);
    const inCloud = LineOfSightSystem.isPositionInCloud(e.position, this.arena.clouds);

    // Out of bounds check
    const distFromOrigin = v3DistXZ(p.position, { x: 0, y: 0, z: 0 });
    const arenaWidth = this.arena.bounds.maxX - this.arena.bounds.minX;
    const outOfBoundsWarning = distFromOrigin > arenaWidth / 2 - 25;

    return {
      player: {
        hull: p.hull,
        maxHull: p.maxHull,
        engineIntegrity: p.engineIntegrity,
        speed: p.getSpeed(),
        maxSpeed: p.config.maxSpeed,
        throttle: p.throttle,
        altitude: p.position.y,
        heading: normalizeDeg360(-radToDeg(p.yaw)),
        pitch: radToDeg(p.pitch),
        roll: radToDeg(p.roll),
        portReload: portWeapon ? 1 - portWeapon.cooldownRemaining / portWeapon.config.reloadTime : 1,
        portReady: portWeapon ? portWeapon.ready : false,
        starboardReload: stbdWeapon ? 1 - stbdWeapon.cooldownRemaining / stbdWeapon.config.reloadTime : 1,
        starboardReady: stbdWeapon ? stbdWeapon.ready : false,
        harpoonReload: harpoon ? 1 - harpoon.cooldownRemaining / harpoon.config.reloadTime : 1,
        harpoonReady: harpoon ? harpoon.ready : false,
        enemyInPortArc,
        enemyInStarboardArc,
        enemyInHarpoonArc,
        isTethered: p.isTethered,
        tetherRemaining: p.tetherRemaining,
      },
      enemy: {
        name: this.aiController.captain.name,
        doctrine: this.aiController.captain.doctrine,
        hull: e.hull,
        maxHull: e.maxHull,
        distance: dist,
        bearing: bearing,
        inView: hasLOS,
        relativeAltitude: e.position.y - p.position.y,
        isTethered: e.isTethered,
        hasLineOfSight: hasLOS,
        inCloud,
        aiState: this.aiController.currentState,
      },
      combat: {
        recentHitOnEnemy: this.recentHitOnEnemy,
        recentHitOnPlayer: this.recentHitOnPlayer,
        damageDirection: null,
        tetherActive: this.tetherLine !== null,
        outOfBoundsWarning,
      },
      stats: { ...this.stats },
    };
  }
}
