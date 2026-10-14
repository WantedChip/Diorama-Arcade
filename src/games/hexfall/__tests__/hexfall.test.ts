// @ts-ignore
import { describe, expect, it } from 'bun:test';
import { Mech } from '../simulation/Mech';
import { CollisionSystem } from '../simulation/CollisionSystem';
import { TileGrid } from '../simulation/TileGrid';
import { AIController } from '../ai/AIController';
import { GameSimulation } from '../simulation/GameSimulation';
import { MatchSnapshot } from '../types/game';
import {
  ARENA_TUNING,
  CHARGE_TUNING,
  MECH_TUNING,
  SHIELD_TUNING,
  STOMP_TUNING,
} from '../config/tuning';

describe('Hexfall (Kinetic Sumo - DA-02) Physics & Simulation Suite', () => {
  describe('AI Controller & State Machine (CRIT-01, HIGH-04, MED-04)', () => {
    it('decrements retreatTimer by dt and clamps at 0', () => {
      const mech = new Mech('bot_test', 'Test Bot', false, { x: 0, y: 0, z: 0 }, '#f00');
      const ai = new AIController(mech, 'normal');
      const grid = new TileGrid();

      ai.retreatTimer = 1.5;
      ai.update(0.5, [mech], grid);
      expect(ai.retreatTimer).toBeCloseTo(1.0, 4);

      mech.data.position.x += 0.5;
      ai.update(0.5, [mech], grid);
      expect(ai.retreatTimer).toBeCloseTo(0.5, 4);

      mech.data.position.x += 0.5;
      ai.update(0.6, [mech], grid);
      expect(ai.retreatTimer).toBe(0);
    });
  });

  describe('Decoupled Knockback Kinetics & Directional Influence (CRIT-02)', () => {
    it('preserves knockback under exponential drag and prevents motor steering from erasing it in 33ms', () => {
      const mech = new Mech('mech_kb', 'Vanguard', true, { x: 0, y: 0, z: 0 }, '#38bdf8');
      
      // Apply initial horizontal knockback impulse
      const initialImpulse = 18.0;
      mech.applyKnockback(initialImpulse, 0, false);
      expect(mech.knockbackVelocity.x).toBe(initialImpulse);

      // Provide full opposite motor input (player slamming left while knocked right)
      const oppositeInput = { x: -1.0, z: 0 };
      const dt = 1 / 60; // 16.6ms

      // Frame 1
      mech.updateMovement(dt, oppositeInput);
      const expectedKb1 = initialImpulse * Math.exp(-5.2 * dt);
      expect(mech.knockbackVelocity.x).toBeCloseTo(expectedKb1, 2);

      // Frame 2 (33.3ms total)
      mech.updateMovement(dt, oppositeInput);
      const expectedKb2 = expectedKb1 * Math.exp(-5.2 * dt);
      expect(mech.knockbackVelocity.x).toBeCloseTo(expectedKb2, 2);

      // Verify knockback remains high (> 14.5 m/s) and was NOT overwritten to 0 by motor velocity
      expect(mech.knockbackVelocity.x).toBeGreaterThan(14.5);
      // Verify motor velocity independently responds toward negative input
      expect(mech.data.velocity.x).toBeLessThan(0);
    });

    it('deflects knockback trajectory via Directional Influence (DI) during high knockback', () => {
      const mech = new Mech('mech_di', 'Vanguard', true, { x: 0, y: 0, z: 0 }, '#38bdf8');
      
      // Launched along +Z axis
      mech.applyKnockback(0, 12.0, false);
      expect(mech.knockbackVelocity.x).toBe(0);
      expect(mech.knockbackVelocity.z).toBe(12.0);

      // Player applies pure lateral DI (+X)
      const lateralInput = { x: 1.0, z: 0 };
      mech.updateMovement(1 / 60, lateralInput);

      // Directional Influence should have introduced a positive X component to knockback trajectory
      expect(mech.knockbackVelocity.x).toBeGreaterThan(0.2);
      expect(mech.knockbackVelocity.z).toBeGreaterThan(10.0);
    });
  });

  describe('Collision System Recoil & Parry Velocity Zeroing (CRIT-03, LOW-02)', () => {
    it('zeroes forward dash velocity of charger upon normal hit and applies self-recoil', () => {
      const charger = new Mech('charger', 'Charger', false, { x: 0, y: 0, z: 0 }, '#f00');
      const target = new Mech('target', 'Target', true, { x: 1.0, y: 0, z: 0 }, '#0f0');

      charger.triggerCharge({ x: 1, z: 0 });
      charger.data.abilities.charge.windupRemaining = 0;
      charger.data.abilities.charge.activeTime = 0.2;
      charger.data.velocity = { x: CHARGE_TUNING.dashSpeed, y: 0, z: 0 };

      CollisionSystem.resolveMechCollisions([charger, target], undefined, 1.0);

      // CRIT-03: Charger's forward motor velocity must be zeroed immediately
      expect(charger.data.velocity.x).toBe(0);
      expect(charger.data.velocity.z).toBe(0);

      // Charger receives self-recoil knockback in opposite direction (-X)
      expect(charger.knockbackVelocity.x).toBeCloseTo(-CHARGE_TUNING.selfRecoilOnHit, 2);

      // Target receives charge knockback impulse in forward direction (+X)
      expect(target.knockbackVelocity.x).toBeCloseTo(CHARGE_TUNING.knockbackImpulse, 2);
      expect(target.lastPushedBy).toBe('charger');
    });

    it('zeroes forward dash velocity of charger upon shield parry and applies reflected knockback with stagger', () => {
      const charger = new Mech('charger', 'Charger', false, { x: 0, y: 0, z: 0 }, '#f00');
      const defender = new Mech('defender', 'Defender', true, { x: 1.0, y: 0, z: 0 }, '#0f0');

      charger.triggerCharge({ x: 1, z: 0 });
      charger.data.abilities.charge.windupRemaining = 0;
      charger.data.abilities.charge.activeTime = 0.2;
      charger.data.velocity = { x: CHARGE_TUNING.dashSpeed, y: 0, z: 0 };

      defender.triggerShield();
      defender.data.abilities.shield.windupRemaining = 0;
      defender.data.abilities.shield.activeTime = 0.25;

      CollisionSystem.resolveMechCollisions([charger, defender], undefined, 2.5);

      // CRIT-03: Charger dash speed zeroed
      expect(charger.data.velocity.x).toBe(0);
      expect(charger.data.velocity.z).toBe(0);

      // Charger thrown backwards with reflected knockback and staggered
      expect(charger.knockbackVelocity.x).toBeCloseTo(-CHARGE_TUNING.reflectedKnockback, 2);
      expect(charger.data.state).toBe('staggered');
      expect(charger.data.abilities.charge.isActive).toBe(false);

      // Defender successfully parried
      expect(defender.data.parries).toBe(1);
      expect(defender.data.state).toBe('active');
    });

    it('zeroes both forward dash velocities upon head-on charge clash', () => {
      const mechA = new Mech('a', 'Mech A', true, { x: 0, y: 0, z: 0 }, '#00f');
      const mechB = new Mech('b', 'Mech B', false, { x: 1.0, y: 0, z: 0 }, '#f00');

      mechA.triggerCharge({ x: 1, z: 0 });
      mechA.data.abilities.charge.windupRemaining = 0;
      mechA.data.abilities.charge.activeTime = 0.2;
      mechA.data.velocity = { x: CHARGE_TUNING.dashSpeed, y: 0, z: 0 };

      mechB.triggerCharge({ x: -1, z: 0 });
      mechB.data.abilities.charge.windupRemaining = 0;
      mechB.data.abilities.charge.activeTime = 0.2;
      mechB.data.velocity = { x: -CHARGE_TUNING.dashSpeed, y: 0, z: 0 };

      CollisionSystem.resolveMechCollisions([mechA, mechB], undefined, 3.0);

      // CRIT-03: Both mechs have their forward dash velocities zeroed
      expect(mechA.data.velocity.x).toBe(0);
      expect(mechB.data.velocity.x).toBe(0);

      // Both experience clash recoil and stagger
      expect(mechA.knockbackVelocity.x).toBeLessThan(0);
      expect(mechB.knockbackVelocity.x).toBeGreaterThan(0);
      expect(mechA.data.state).toBe('staggered');
      expect(mechB.data.state).toBe('staggered');
    });

    it('handles exact zero-distance coincidence without NaN (LOW-02)', () => {
      const mechA = new Mech('a', 'A', true, { x: 5.0, y: 0, z: 5.0 }, '#fff');
      const mechB = new Mech('b', 'B', false, { x: 5.0, y: 0, z: 5.0 }, '#fff');

      expect(() => {
        CollisionSystem.resolveMechCollisions([mechA, mechB], undefined, 0);
      }).not.toThrow();

      expect(Number.isNaN(mechA.data.position.x)).toBe(false);
      expect(Number.isNaN(mechB.data.position.x)).toBe(false);
      // Separated apart
      expect(mechA.data.position.x).not.toBe(mechB.data.position.x);
    });
  });

  describe('Tile Grid Dwell Decay, Core Survival & Stomp Exclude (HIGH-05, MED-05, LOW-01)', () => {
    it('smoothly decays dwell timer on unoccupied intact tiles', () => {
      const grid = new TileGrid();
      const originTile = grid.getTileAt({ q: 0, r: 0 });
      expect(originTile).toBeDefined();

      if (originTile) {
        originTile.dwellTimer = 0.30;
        // Update grid with an occupied set that does NOT include originTile
        const occupiedIds = new Set<string>(['other_tile_id']);
        grid.update(0.1, undefined, undefined, occupiedIds);

        // Should decay by dt * 2.0 = 0.20 -> 0.10
        expect(originTile.dwellTimer).toBeCloseTo(0.10, 4);

        grid.update(0.1, undefined, undefined, occupiedIds);
        expect(originTile.dwellTimer).toBe(0);
      }
    });

    it('halts collapse timer progression when only core remains (outermost <= 1)', () => {
      const grid = new TileGrid();
      
      // Destroy all rings greater than 1
      for (const tile of grid.tiles.values()) {
        const ring = Math.max(Math.abs(tile.coord.q), Math.abs(tile.coord.r), Math.abs(-tile.coord.q - tile.coord.r));
        if (ring > 1) {
          tile.state = 'gone';
        }
      }

      expect(grid.getOutermostIntactRing()).toBeLessThanOrEqual(1);

      // Advance time by 10 seconds
      grid.update(10.0);

      // Collapse timer should be clamped at 0 and no collapse warning active
      expect(grid.collapseTimer).toBe(0);
      expect(grid.collapseWarningRing).toBeNull();
    });

    it('stomp shockwave excludes the stompers own tile from cracking (LOW-01)', () => {
      const grid = new TileGrid();
      const centerTile = grid.getTileAt({ q: 0, r: 0 });
      expect(centerTile).toBeDefined();
      expect(centerTile?.state).toBe('intact');

      // Stomp at origin excluding (0, 0)
      grid.crackRadius(
        { x: 0, z: 0 },
        STOMP_TUNING.tileCrackRadius,
        undefined,
        { q: 0, r: 0 }
      );

      // Center tile remains intact
      expect(centerTile?.state).toBe('intact');

      // Neighbor tile within 2.4m should be cracked
      const neighborTile = grid.getTileAt({ q: 1, r: 0 });
      expect(neighborTile?.state).toBe('cracked');
    });
  });

  describe('Stomp Windup Delay & Discharge Signal (HIGH-03)', () => {
    it('delays shockwave until windupRemaining reaches 0 and raises stompPendingDischarge', () => {
      const mech = new Mech('stomper', 'Stomper', true, { x: 0, y: 0, z: 0 }, '#38bdf8');
      
      mech.triggerStomp();
      expect(mech.data.state).toBe('stomping');
      expect(mech.stompPendingDischarge).toBe(false);

      // Halfway through windup
      const halfDt = STOMP_TUNING.windupTime * 0.5;
      mech.updateMovement(halfDt, { x: 0, z: 0 });
      expect(mech.stompPendingDischarge).toBe(false);
      expect(mech.data.abilities.stomp.windupRemaining).toBeGreaterThan(0);

      // Complete windup
      const finishDt = STOMP_TUNING.windupTime * 0.6;
      mech.updateMovement(finishDt, { x: 0, z: 0 });
      expect(mech.stompPendingDischarge).toBe(true);
      expect(mech.data.abilities.stomp.windupRemaining).toBeLessThanOrEqual(0);
    });
  });

  describe('Kill Credit Attribution Window (MED-02)', () => {
    it('credits kill to pusher only if victim falls within 4.0 seconds of push', () => {
      const sim = new GameSimulation();
      sim.startMatch();
      // Fast forward past countdown
      sim.update(3.5);
      expect(sim.phase).toBe('battle');

      const player = sim.playerMech;
      const bot1 = sim.mechs.find(m => m.data.id === 'bot_1');
      const bot2 = sim.mechs.find(m => m.data.id === 'bot_2');
      expect(player).toBeDefined();
      expect(bot1).toBeDefined();
      expect(bot2).toBeDefined();

      if (!player || !bot1 || !bot2) return;

      // Push bot1 at duration = 10.0s
      sim.stats.duration = 10.0;
      bot1.lastPushedBy = player.data.id;
      bot1.lastPushedTime = 10.0;

      // Push bot2 at duration = 5.0s (old push)
      bot2.lastPushedBy = player.data.id;
      bot2.lastPushedTime = 5.0;

      // At duration = 12.0s:
      // bot1 fell after 2.0s (<= 4.0s) -> should be credited
      // bot2 fell after 7.0s (> 4.0s) -> should NOT be credited
      sim.stats.duration = 12.0;

      // Eliminate bot1 during simulation step
      bot1.data.state = 'falling';
      bot1.data.position.y = MECH_TUNING.fallEliminationY + 0.1;
      bot1.data.velocity.y = -10.0;
      sim.update(1 / 60);

      expect(player.data.kills).toBe(1);

      // Eliminate bot2 during simulation step
      bot2.data.state = 'falling';
      bot2.data.position.y = MECH_TUNING.fallEliminationY + 0.1;
      bot2.data.velocity.y = -10.0;
      sim.update(1 / 60);

      // Player kill count should still be 1 (bot2 not credited because > 4.0s)
      expect(player.data.kills).toBe(1);
    });
  });

  describe('Support Grace Period & Dwell Cracking (HIGH-05, LOW-03)', () => {
    it('cracks tile when mech dwells for ARENA_TUNING.dwellCrackTime', () => {
      const grid = new TileGrid();
      const mech = new Mech('dweller', 'Dweller', true, { x: 0, y: 0, z: 0 }, '#38bdf8');
      const originTile = grid.getTileAt({ q: 0, r: 0 });
      expect(originTile?.state).toBe('intact');

      // Mech stands on tile for dwellCrackTime - 0.05
      mech.checkSupport(grid, ARENA_TUNING.dwellCrackTime - 0.05);
      expect(originTile?.state).toBe('intact');

      // Mech stands for remaining time
      mech.checkSupport(grid, 0.1);
      expect(originTile?.state).toBe('cracked');
    });

    it('transitions to falling and resets wasSupported to false when grace timer expires (LOW-03)', () => {
      const grid = new TileGrid();
      // Place mech over void (far outside arena radius)
      const mech = new Mech('floater', 'Floater', true, { x: 50.0, y: 0, z: 50.0 }, '#38bdf8');
      expect(mech.wasSupported).toBe(true);

      // Halfway through grace period
      mech.checkSupport(grid, MECH_TUNING.fallGracePeriod * 0.5);
      expect(mech.data.state).toBe('active');
      expect(mech.wasSupported).toBe(true);

      // Exceed grace period
      mech.checkSupport(grid, MECH_TUNING.fallGracePeriod * 0.6);
      expect(mech.data.state).toBe('falling');
      expect(mech.data.supported).toBe(false);
      expect(mech.wasSupported).toBe(false);
    });
  });

  describe('AI Lookahead Trajectory Simulation (HIGH-04)', () => {
    it('aborts charge when forward trajectory leads over an abyss or missing tile', () => {
      const grid = new TileGrid();
      // Place bot on outer edge tile facing toward the abyss (+X)
      // Platform radius is 10 (outermost intact ring ~17.0m in world coords)
      const bot = new Mech('bot_edge', 'Edge Bot', false, { x: 17.0, y: 0, z: 0 }, '#f43f5e');
      // Target is out in the abyss at x = 22.0m (within charge range dist < 10)
      const target = new Mech('target_void', 'Void Target', true, { x: 22.0, y: 0, z: 0 }, '#38bdf8');
      const ai = new AIController(bot, 'hard');

      ai.targetMech = target;
      ai.reactionTimer = 0; // Trigger immediate evaluation
      bot.data.abilities.charge.cooldownRemaining = 0;
      bot.data.state = 'active';

      // Update AI
      ai.update(0.1, [bot, target], grid);

      // AI should recognize path is unsafe across the abyss and abort charge to reposition
      expect(bot.data.state).not.toBe('charging');
      expect(ai.state).toBe('reposition');
    });
  });

  describe('Kinetic Shield Movement Slow (SHIELD_TUNING)', () => {
    it('reduces motor acceleration and top speed during active shield window', () => {
      const mech = new Mech('shielder', 'Shield Mech', true, { x: 0, y: 0, z: 0 }, '#38bdf8');
      mech.triggerShield();
      mech.data.abilities.shield.windupRemaining = 0; // Past windup
      expect(mech.data.state).toBe('shielding');

      // Apply forward input
      mech.updateMovement(0.1, { x: 0, z: 1.0 });

      // With controlFactor = 0.5, target velocity is maxMoveSpeed * 0.5 (3.5 m/s)
      expect(mech.data.velocity.z).toBeLessThanOrEqual(MECH_TUNING.maxMoveSpeed * 0.5 + 0.1);
    });
  });

  describe('HUD Collapse Timer Synchronization (CRIT-04)', () => {
    it('synchronizes remaining time countdown with ARENA_TUNING.collapseWaveInterval', () => {
      const sim = new GameSimulation();
      let lastSnapshot: MatchSnapshot | null = null;
      sim.setSnapshotCallback(snap => {
        lastSnapshot = snap;
      });

      sim.startMatch();
      sim.update(3.5); // countdown finished, enters battle

      // Simulate 2.0 seconds of battle
      sim.update(2.0);

      const expectedRemaining = ARENA_TUNING.collapseWaveInterval - 2.0;
      expect(lastSnapshot).toBeDefined();
      expect(lastSnapshot!.collapseTimer).toBeCloseTo(expectedRemaining, 1);
    });
  });
});

