// @ts-ignore
import { describe, expect, test } from 'bun:test';
import { Ship } from '../game/simulation/Ship';
import { BattleSimulation } from '../game/simulation/BattleSimulation';
import { DamageSystem } from '../game/simulation/DamageSystem';
import { CollisionSystem } from '../game/simulation/CollisionSystem';
import { ProjectileSystem } from '../game/simulation/Projectile';
import { AIController } from '../game/ai/AIController';
import { PLAYER_SHIP_PRESETS } from '../data/shipPresets';
import { ENEMY_CAPTAINS } from '../data/enemyCaptains';
import { IslandCollider } from '../types/game';

describe('Aetherwake (Specimen DA-01) Verification Suite', () => {
  const kestrelConfig = PLAYER_SHIP_PRESETS.find((s) => s.id === 'kestrel')!;
  const bastionConfig = PLAYER_SHIP_PRESETS.find((s) => s.id === 'bastion')!;
  const duelistCaptain = ENEMY_CAPTAINS.find((c) => c.id === 'vessa-longshot')!;

  // --------------------------------------------------------------------------
  // 1. Harpoon Dynamic Tracking & Vertical Trajectory (BUG-AW-02 & BUG-AW-06)
  // --------------------------------------------------------------------------
  describe('Harpoon Mechanics & Dynamic Tether Tracking', () => {
    test('spawnHarpoon calculates elevated trajectory when target altitude is higher', () => {
      const owner = {
        id: 'player',
        position: { x: 0, y: 30, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        yaw: 0,
      };

      // Target at higher altitude: Y = 70 (delta = +40)
      const elevatedHarpoon = ProjectileSystem.spawnHarpoon(owner, {
        projectileSpeed: 70,
        damage: 18,
        targetAltitude: 70,
      });

      // Target at lower altitude: Y = 10 (delta = -20)
      const lowerHarpoon = ProjectileSystem.spawnHarpoon(owner, {
        projectileSpeed: 70,
        damage: 18,
        targetAltitude: 10,
      });

      // Target at same altitude
      const levelHarpoon = ProjectileSystem.spawnHarpoon(owner, {
        projectileSpeed: 70,
        damage: 18,
        targetAltitude: 30,
      });

      expect(elevatedHarpoon.velocity.y).toBeGreaterThan(levelHarpoon.velocity.y);
      expect(levelHarpoon.velocity.y).toBeGreaterThan(lowerHarpoon.velocity.y);
      // Verify elevated harpoon has significant upward velocity to counter gravity and climb 40m
      expect(elevatedHarpoon.velocity.y).toBeGreaterThan(20);
    });

    test('tether pulls target ship dynamically toward moving shooter position', () => {
      const ship = new Ship('target', 'enemy', kestrelConfig, { x: 0, y: 40, z: 0 }, 0);
      const initialAttackerPos = { x: 0, y: 40, z: -50 };

      // Apply tether at initial attacker position
      ship.applyTether('player', 6.0, 0.4, initialAttackerPos);
      expect(ship.isTethered).toBe(true);

      // Shooter moves to new position on the right (X = 60, Z = 0)
      const movedAttackerPos = { x: 60, y: 40, z: 0 };
      ship.tetherPullPos = { ...movedAttackerPos };

      // Simulate a physics step (dt = 0.1)
      ship.updateMovement(
        { throttleUp: false, throttleDown: false, turnLeft: false, turnRight: false, ascend: false, descend: false },
        0.1
      );

      // Verify ship was pulled towards the positive X axis (movedAttackerPos), NOT negative Z
      expect(ship.velocity.x).toBeGreaterThan(0.2);
      expect(ship.position.x).toBeGreaterThan(0.01);
    });
  });

  // --------------------------------------------------------------------------
  // 2. Collision Bounce Vector Retention & Impulse Blend (BUG-AW-03)
  // --------------------------------------------------------------------------
  describe('Collision Bounce Vector Retention with Forward Thrust', () => {
    test('terrain deflection impulse persists across frames without being overwritten by forward thrust', () => {
      const ship = new Ship('player', 'player', kestrelConfig, { x: 0, y: 38, z: 100 }, 0);
      // Ship moving forward north (yaw = 0 means forward is -Z)
      ship.throttle = 1.0;
      ship.velocity = { x: 0, y: 0, z: -15 };

      // Simulate terrain obstacle on the right side causing an elastic bounce to the left (-X)
      const obstacleCollider: IslandCollider = {
        type: 'cylinder',
        center: { x: 5, y: 38, z: 95 },
        radius: 6,
        height: 60,
      };

      CollisionSystem.resolveShipTerrainCollisions(ship, [obstacleCollider]);

      // Verify bounce impulse was added to impulseVelocity
      expect(ship.impulseVelocity.x).toBeLessThan(0); // deflected left (-X)
      const initialBounceImpulseX = ship.impulseVelocity.x;

      // Next frame: ship throttles forward with maximum acceleration
      ship.updateMovement(
        { throttleUp: true, throttleDown: false, turnLeft: false, turnRight: false, ascend: false, descend: false },
        0.05
      );

      // The impulse must NOT be 0! It must blend with forward thrust
      expect(ship.impulseVelocity.x).toBeLessThan(0);
      expect(ship.velocity.x).toBeLessThan(0); // Ship is drifting left due to bounce
      // Impulse should decay slightly due to drag, but retain > 85% of momentum on next frame
      expect(Math.abs(ship.impulseVelocity.x)).toBeGreaterThan(Math.abs(initialBounceImpulseX) * 0.85);
    });

    test('safe division when maxSpeed is zero does not produce NaN', () => {
      const zeroSpeedConfig = { ...kestrelConfig, maxSpeed: 0 };
      const ship = new Ship('zero', 'player', zeroSpeedConfig, { x: 0, y: 30, z: 0 }, 0);
      ship.updateMovement(
        { throttleUp: true, turnLeft: true, throttleDown: false, turnRight: false, ascend: false, descend: false },
        0.05
      );

      expect(Number.isNaN(ship.yawVelocity)).toBe(false);
      expect(Number.isNaN(ship.velocity.x)).toBe(false);
      expect(Number.isNaN(ship.roll)).toBe(false);
    });
  });

  // --------------------------------------------------------------------------
  // 3. Buoyancy Swell, Rudder Roll & Broadside Recoil
  // --------------------------------------------------------------------------
  describe('Visual Buoyancy, Rudder Roll & Broadside Recoil', () => {
    test('harmonic buoyancy swell oscillates continuously', () => {
      const ship = new Ship('player', 'player', kestrelConfig, { x: 0, y: 38, z: 0 }, 0);
      const swellValues: number[] = [];

      for (let i = 0; i < 20; i++) {
        ship.updateMovement(
          { throttleUp: false, throttleDown: false, turnLeft: false, turnRight: false, ascend: false, descend: false },
          0.1
        );
        swellValues.push(ship.swellOffset);
      }

      // Verify swell values are within +/-0.5m
      swellValues.forEach((v) => {
        expect(v).toBeGreaterThanOrEqual(-0.55);
        expect(v).toBeLessThanOrEqual(0.55);
      });

      // Verify values oscillate rather than being static
      const minVal = Math.min(...swellValues);
      const maxVal = Math.max(...swellValues);
      expect(maxVal - minVal).toBeGreaterThan(0.1);
    });

    test('rudder steering produces inertia roll bank', () => {
      const ship = new Ship('player', 'player', kestrelConfig, { x: 0, y: 38, z: 0 }, 0);
      ship.throttle = 1.0;

      // Turn left for several frames
      for (let i = 0; i < 10; i++) {
        ship.updateMovement(
          { throttleUp: false, throttleDown: false, turnLeft: true, turnRight: false, ascend: false, descend: false },
          0.05
        );
      }

      // Yaw velocity should be positive and roll should bank into turn
      expect(ship.yawVelocity).toBeGreaterThan(0.2);
      expect(ship.roll).toBeGreaterThan(0.05);
    });

    test('broadside recoil kicks ship laterally and rolls deck away from blast', () => {
      const ship = new Ship('player', 'player', kestrelConfig, { x: 0, y: 38, z: 0 }, 0);
      expect(ship.impulseVelocity.x).toBe(0);

      // Starboard broadside fire (starboard is +X local, blast pushes to port -X local)
      ship.applyRecoil('starboard', 4.0);

      expect(ship.impulseVelocity.x).toBeLessThan(-3.0);
      expect(ship.roll).toBeLessThan(-0.05);
      expect(ship.stbdRecoilTimer).toBe(0.35);

      // Port broadside fire (pushes to starboard +X local)
      ship.applyRecoil('port', 4.0);
      expect(ship.portRecoilTimer).toBe(0.35);
    });
  });

  // --------------------------------------------------------------------------
  // 4. Armor Damage Scaling & Hit Zone Resolution (BUG-AW-08)
  // --------------------------------------------------------------------------
  describe('Armor Damage Scaling & Zone Mitigation', () => {
    test('rear engine hit applies direct ship rear armor without compounding', () => {
      const ship = new Ship('bastion', 'enemy', bastionConfig, { x: 0, y: 38, z: 0 }, 0);
      // In Three.js forward is -Z. Stern/rear is along +Z (normalizedLongitudinal < -0.45)
      const sternHitPos = { x: 0, y: 38, z: 4.5 };

      const { zone, multiplier, isEngineBay } = DamageSystem.calculateHitZone(ship, sternHitPos);

      expect(zone).toBe('engine');
      expect(isEngineBay).toBe(true);
      // Bastion rear armor is 1.9. It should NOT be multiplied twice with 1.75 (which would yield 3.325)
      expect(multiplier).toBe(bastionConfig.armorRear);
      expect(multiplier).toBe(1.9);
      expect(multiplier).toBeLessThan(2.5); // Ensures no compounding
    });

    test('bow hit applies prow armor mitigation', () => {
      const ship = new Ship('bastion', 'enemy', bastionConfig, { x: 0, y: 38, z: 0 }, 0);
      // Bow is along -Z (normalizedLongitudinal > 0.5)
      const bowHitPos = { x: 0, y: 38, z: -4.5 };

      const { zone, multiplier, isEngineBay } = DamageSystem.calculateHitZone(ship, bowHitPos);

      expect(zone).toBe('bow');
      expect(isEngineBay).toBe(false);
      // Bastion front armor is 0.5 (heavy reinforced prow)
      expect(multiplier).toBe(bastionConfig.armorFront);
      expect(multiplier).toBe(0.5);
    });

    test('mid hull hit applies side armor rating', () => {
      const ship = new Ship('kestrel', 'player', kestrelConfig, { x: 0, y: 38, z: 0 }, 0);
      const sideHitPos = { x: 1.8, y: 38, z: 0 };

      const { zone, multiplier, isEngineBay } = DamageSystem.calculateHitZone(ship, sideHitPos);

      expect(zone).toBe('mid');
      expect(isEngineBay).toBe(false);
      expect(multiplier).toBe(kestrelConfig.armorSide);
      expect(multiplier).toBe(1.0);
    });
  });

  // --------------------------------------------------------------------------
  // 5. Framerate-Independent AI Orbit Rate (BUG-AW-07)
  // --------------------------------------------------------------------------
  describe('Framerate-Independent AI Orbit Scaling', () => {
    test('AI duelist orbit angular velocity scales strictly with dt', () => {
      const enemyShip60 = new Ship('enemy60', 'enemy', duelistCaptain.shipConfig, { x: 140, y: 40, z: 0 }, Math.PI);
      const enemyShip120 = new Ship('enemy120', 'enemy', duelistCaptain.shipConfig, { x: 140, y: 40, z: 0 }, Math.PI);
      const playerShip = new Ship('player', 'player', kestrelConfig, { x: 0, y: 40, z: 0 }, 0);

      const ai60 = new AIController(enemyShip60, duelistCaptain);
      const ai120 = new AIController(enemyShip120, duelistCaptain);

      ai60.currentState = 'BroadsideDuel';
      ai120.currentState = 'BroadsideDuel';

      // Simulate 1.0 second of real time:
      // 60 fps: 60 steps of dt = 1/60
      const dt60 = 1 / 60;
      for (let i = 0; i < 60; i++) {
        ai60.update(playerShip, [], [], dt60, () => {});
      }

      // 120 fps: 120 steps of dt = 1/120
      const dt120 = 1 / 120;
      for (let i = 0; i < 120; i++) {
        ai120.update(playerShip, [], [], dt120, () => {});
      }

      // Both should have progressed by ~0.48 radians over 1.0 second (within 5% tolerance)
      expect(ai60.orbitAngle).toBeCloseTo(0.48, 1);
      expect(ai120.orbitAngle).toBeCloseTo(0.48, 1);
      expect(Math.abs(ai60.orbitAngle - ai120.orbitAngle)).toBeLessThan(0.02);
    });
  });
});
