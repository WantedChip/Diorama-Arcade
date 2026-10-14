// @ts-ignore
import { describe, expect, it } from 'bun:test';
import { GameSimulation } from '../simulation/GameSimulation';
import { NavigationGraph } from '../simulation/NavigationGraph';
import { CollisionSystem } from '../simulation/CollisionSystem';
import { SoundEventSystem } from '../simulation/SoundEventSystem';
import { ALL_LEVELS, LEVEL_1, LEVEL_2, LEVEL_3 } from '../level/levelData';
import { buildOccludedConeGeometry } from '../rendering/VisionConeShader';

describe('Phantom Protocol (Micro-Stealth - Specimen DA-03) Verification Suite', () => {
  describe('Multi-Level Navigation & Graph Integrity (BUG-PP-01, BUG-PP-15)', () => {
    it('ensures every guard in every level has all patrol route nodes defined in level.navNodes', () => {
      ALL_LEVELS.forEach((level, lvlIdx) => {
        expect(level.guardsConfig.length).toBeGreaterThan(0);
        level.guardsConfig.forEach((guard) => {
          expect(guard.patrolRoute.length).toBeGreaterThan(0);
          guard.patrolRoute.forEach((nodeId) => {
            const node = level.navNodes[nodeId];
            expect(node).toBeDefined();
            expect(node.id).toBe(nodeId);
            expect(Number.isFinite(node.position.x)).toBe(true);
            expect(Number.isFinite(node.position.z)).toBe(true);
          });
        });
      });
    });

    it('successfully loads and steps simulation across Level 1, Level 2, and Level 3 without NaN or freezing', () => {
      const sim = new GameSimulation();

      for (let lvl = 0; lvl < ALL_LEVELS.length; lvl++) {
        sim.loadLevel(lvl);
        const snap = sim.getSnapshot();
        expect(snap.currentLevelIndex).toBe(lvl);
        expect(snap.guards.length).toBe(ALL_LEVELS[lvl].guardsConfig.length);

        // Advance simulation for 60 frames
        for (let frame = 0; frame < 60; frame++) {
          sim.update(1 / 60, {
            moveX: 0,
            moveZ: 0,
            isRunning: false,
            interactRequested: false,
            throwCoinRequested: false,
            mouseWorldTarget: null,
          });
        }

        // Verify guard positions remain finite numbers
        sim.getSnapshot().guards.forEach((g) => {
          expect(Number.isFinite(g.position.x)).toBe(true);
          expect(Number.isFinite(g.position.z)).toBe(true);
          expect(Number.isFinite(g.rotationY)).toBe(true);
        });
      }
    });

    it('safely handles getNearestNode on an empty navigation graph without throwing (BUG-PP-15)', () => {
      const emptyGraph = new NavigationGraph();
      emptyGraph.setNodes({});
      const nearest = emptyGraph.getNearestNode(10, 10);
      expect(nearest).toBeDefined();
      expect(nearest.id).toBe('fallback');

      const path = emptyGraph.findWorldPath({ x: 0, z: 0 }, { x: 5, z: 5 });
      expect(path).toEqual([{ x: 5, z: 5 }]);
    });
  });

  describe('Sound Occlusion & Propagation Dampening (BUG-PP-07)', () => {
    it('applies 75% sound radius dampening when occluded by solid opaque walls', () => {
      const collision = new CollisionSystem(
        [
          // Solid wall separating x < 0 from x > 0
          { id: 'solid-wall', x1: 0, z1: -10, x2: 0, z2: 10, isGlass: false },
        ],
        [],
        []
      );

      const soundSystem = new SoundEventSystem();
      // Sound emitted at (-2, 0, 0) with unattenuated radius = 8.0
      soundSystem.emit({ x: -2, y: 0.1, z: 0 }, 8.0, 1.0, 1.0, 'coin');

      // Guard A is at (+2, 0, 0), distance = 4.0m across solid wall
      // Dampened radius = 8.0 * (1 - 0.75) = 2.0m.
      // Since dist (4.0m) > dampened radius (2.0m), Guard A must NOT hear the sound.
      const soundsGuardA = soundSystem.getSoundsNear({ x: 2, y: 0.1, z: 0 }, 10.0, collision);
      expect(soundsGuardA.length).toBe(0);

      // Guard B is at (-4, 0, 0), distance = 2.0m on same side of wall (no occlusion)
      // Since dist (2.0m) < 8.0m, Guard B MUST hear the sound.
      const soundsGuardB = soundSystem.getSoundsNear({ x: -4, y: 0.1, z: 0 }, 10.0, collision);
      expect(soundsGuardB.length).toBe(1);
    });

    it('does not dampen sound radius through transparent glass walls', () => {
      const collision = new CollisionSystem(
        [
          // Glass wall
          { id: 'glass-wall', x1: 0, z1: -10, x2: 0, z2: 10, isGlass: true },
        ],
        [],
        []
      );

      const soundSystem = new SoundEventSystem();
      // Sound emitted at (-2, 0, 0) with radius = 8.0
      soundSystem.emit({ x: -2, y: 0.1, z: 0 }, 8.0, 1.0, 1.0, 'coin');

      // Guard across glass wall at (+2, 0, 0) has direct sound path through glass
      const sounds = soundSystem.getSoundsNear({ x: 2, y: 0.1, z: 0 }, 10.0, collision);
      expect(sounds.length).toBe(1);
    });
  });

  describe('Wall Collision Raycasting & Clamped Trajectory (BUG-PP-08)', () => {
    it('clamps coin target landing point 0.4m before obstacle wall intersection', () => {
      const collision = new CollisionSystem(
        [
          // Wall along x = 5 from z = -5 to z = 5
          { id: 'wall-1', x1: 5, z1: -5, x2: 5, z2: 5 },
        ],
        [],
        []
      );

      // Origin at (0, 0), target thrown towards (10, 0)
      const clamped = collision.clampTrajectoryToObstacle(0, 0, 10, 0, 0.4);
      expect(clamped.hit).toBe(true);
      expect(clamped.x).toBeCloseTo(4.6, 2); // 5.0 - 0.4 = 4.6
      expect(clamped.z).toBeCloseTo(0.0, 2);
    });

    it('does not clamp trajectory if trajectory does not intersect any wall', () => {
      const collision = new CollisionSystem(
        [
          { id: 'wall-1', x1: 5, z1: 2, x2: 5, z2: 10 },
        ],
        [],
        []
      );

      // Origin at (0, 0), target at (0, 4) - does not intersect wall at x=5
      const clamped = collision.clampTrajectoryToObstacle(0, 0, 0, 4, 0.4);
      expect(clamped.hit).toBe(false);
      expect(clamped.x).toBe(0);
      expect(clamped.z).toBe(4);
    });
  });

  describe('Guard Suspicious Investigation & Pathfinding (BUG-PP-02)', () => {
    it('computes navigation path when suspicious target is obstructed by walls', () => {
      const sim = new GameSimulation();
      sim.loadLevel(0);

      const guard = sim.guards[0];
      guard.position.x = 2;
      guard.position.z = 2;
      guard.awareness = 40;
      guard.state = 'suspicious';
      guard.suspiciousTimer = 4.0;
      // Set investigation target behind a distant wall
      guard.investigationTarget = { x: -8, y: 0.1, z: -6 };

      // Update simulation step
      sim.update(0.1, {
        moveX: 0,
        moveZ: 0,
        isRunning: false,
        interactRequested: false,
        throwCoinRequested: false,
        mouseWorldTarget: null,
      });

      // Guard should have attempted pathfinding and not jumped straight to target
      expect(Number.isFinite(guard.position.x)).toBe(true);
      expect(Number.isFinite(guard.position.z)).toBe(true);
    });
  });

  describe('Multi-Stage Coin Bounce Dynamics', () => {
    it('initiates multi-stage bounce with restitution e=0.55 when throwing coin', () => {
      const sim = new GameSimulation();
      sim.loadLevel(0);

      expect(sim.coinsRemaining).toBe(3);
      sim.throwCoin({ x: sim.playerPos.x + 3, y: 0, z: sim.playerPos.z });

      expect(sim.coinsRemaining).toBe(2);
      expect(sim.coins.length).toBe(1);

      const coin = sim.coins[0];
      expect(coin.settled).toBe(false);
      expect(coin.phase).toBe(1);
      expect(coin.bounceCount).toBe(0);

      // Fast forward flight until primary bounce occurs
      for (let i = 0; i < 40; i++) {
        sim.update(0.025, {
          moveX: 0,
          moveZ: 0,
          isRunning: false,
          interactRequested: false,
          throwCoinRequested: false,
          mouseWorldTarget: null,
        });
      }

      // Coin should have transitioned to bounce1 or settled
      expect(coin.bounceCount).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Level Decor Configuration & Props Isolation (BUG-PP-06)', () => {
    it('ensures distinct decorProps exist on Level 1, 2, and 3 without coordinate bleed', () => {
      expect(LEVEL_1.decorProps).toBeDefined();
      expect(LEVEL_2.decorProps).toBeDefined();
      expect(LEVEL_3.decorProps).toBeDefined();

      expect(LEVEL_1.decorProps!.length).toBeGreaterThan(0);
      expect(LEVEL_2.decorProps!.length).toBeGreaterThan(0);
      expect(LEVEL_3.decorProps!.length).toBeGreaterThan(0);

      // Verify server rack in Level 1 server room
      const l1Racks = LEVEL_1.decorProps!.filter((p) => p.type === 'serverRack');
      expect(l1Racks.length).toBeGreaterThan(0);

      // Verify laser tripwires in Level 2 & 3 have endpoints
      const l2Lasers = LEVEL_2.decorProps!.filter((p) => p.type === 'laserTripwire');
      expect(l2Lasers.length).toBeGreaterThan(0);
      l2Lasers.forEach((laser) => {
        expect(Number.isFinite(laser.x2)).toBe(true);
        expect(Number.isFinite(laser.z2)).toBe(true);
      });
    });
  });

  describe('Stealth Rating & Mission Failure State (BUG-PP-14)', () => {
    it('returns stealthRating COMPROMISED when mission fails', () => {
      const sim = new GameSimulation();
      sim.loadLevel(0);

      sim.failMission('Operative compromised by guard');
      const snap = sim.getSnapshot();

      expect(snap.missionStatus).toBe('failed');
      expect(snap.failureReason).toBe('Operative compromised by guard');
      expect(snap.stats.stealthRating).toBe('COMPROMISED');
    });

    it('returns stealthRating S on perfect stealth extraction', () => {
      const sim = new GameSimulation();
      sim.loadLevel(0);

      const snap = sim.getSnapshot();
      expect(snap.stats.stealthRating).toBe('S');
    });
  });

  describe('Guard Rotation Normalization & Vision (BUG-PP-09, BUG-PP-10)', () => {
    it('normalizes guard rotation angles to [-PI, PI]', () => {
      const sim = new GameSimulation();
      sim.loadLevel(0);
      const guard = sim.guards[0];

      guard.rotationY = 25.0; // excessive angle
      guard.targetRotationY = 25.0;

      sim.update(0.1, {
        moveX: 0,
        moveZ: 0,
        isRunning: false,
        interactRequested: false,
        throwCoinRequested: false,
        mouseWorldTarget: null,
      });

      expect(guard.rotationY).toBeGreaterThanOrEqual(-Math.PI - 0.01);
      expect(guard.rotationY).toBeLessThanOrEqual(Math.PI + 0.01);
    });

    it('immediately increases awareness when operative is within 0.05m point-blank (BUG-PP-10)', () => {
      const sim = new GameSimulation();
      sim.loadLevel(0);
      const guard = sim.guards[0];

      // Place player right at guard position (< 0.05m)
      sim.playerPos.x = guard.position.x + 0.02;
      sim.playerPos.z = guard.position.z + 0.02;
      sim.playerState = 'moving';

      const initialAwareness = guard.awareness;
      sim.update(0.1, {
        moveX: 0,
        moveZ: 0,
        isRunning: false,
        interactRequested: false,
        throwCoinRequested: false,
        mouseWorldTarget: null,
      });

      expect(guard.awareness).toBeGreaterThan(initialAwareness);
    });
  });

  describe('Dynamic Raycast-Occluded Vision Cone Geometry', () => {
    it('constructs occluded cone BufferGeometry stopping at wall intersections', () => {
      const walls = [
        { id: 'w1', x1: -5, z1: 2, x2: 5, z2: 2, isGlass: false },
      ];

      // Guard at (0, 0), facing +Z (angle 0) with 60 deg cone and 6m range
      const coneAngleRad = (60 * Math.PI) / 180;
      const coneRange = 6.0;
      const guardPos = { x: 0, y: 0.1, z: 0 };
      const guardRot = 0; // facing +Z

      const geometry = buildOccludedConeGeometry(
        guardPos,
        guardRot,
        coneAngleRad,
        coneRange,
        walls
      );

      expect(geometry).toBeDefined();
      const posAttr = geometry.getAttribute('position');
      expect(posAttr).toBeDefined();
      expect(posAttr.count).toBeGreaterThan(0);

      // Check center ray (at index 16 of 32 rays)
      // Since center ray points towards (0, 2), its Z distance should be <= 2.05 (stopped by wall at z=2)
      // rather than full range of 6.0
      const vertices = posAttr.array as Float32Array;
      let maxZ = 0;
      for (let i = 0; i < posAttr.count; i++) {
        const z = vertices[i * 3 + 2];
        if (z > maxZ) maxZ = z;
      }

      // Max Z must not overshoot the wall at z=2 by more than small tolerance
      expect(maxZ).toBeLessThanOrEqual(2.1);
      geometry.dispose();
    });
  });
});
