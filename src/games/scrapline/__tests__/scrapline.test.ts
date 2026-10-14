// @ts-ignore
import { describe, expect, it } from 'bun:test';
import { GameSimulation, PlayerInput } from '../game/simulation/GameSimulation';
import { TUG_TUNING, TETHER_TUNING, BOOST_TUNING, ARENA_TUNING } from '../config/tuning';

const dummyInput: PlayerInput = {
  forward: false,
  reverse: false,
  turnLeft: false,
  turnRight: false,
  boostPressed: false,
  tetherPressed: false,
};

describe('Scrapline (Magnet Rodeo) Physics & Simulation', () => {
  it('normalizes AI heading to [-PI, PI]', () => {
    const sim = new GameSimulation('normal');
    sim.phase = 'match';

    // Test large positive heading
    sim.ai.heading = 18.5;
    sim.update(1 / 60, dummyInput);

    expect(sim.ai.heading).toBeGreaterThanOrEqual(-Math.PI);
    expect(sim.ai.heading).toBeLessThanOrEqual(Math.PI);

    // Test large negative heading
    sim.ai.heading = -27.3;
    sim.update(1 / 60, dummyInput);

    expect(sim.ai.heading).toBeGreaterThanOrEqual(-Math.PI);
    expect(sim.ai.heading).toBeLessThanOrEqual(Math.PI);
  });

  it('clamps spring force to <= 95.0N to prevent numerical explosion', () => {
    const sim = new GameSimulation('normal');
    sim.phase = 'match';

    const cargo = sim.cargos[0];
    sim.player.tetherTargetId = cargo.id;
    cargo.tetheredByPlayer = true;

    // Position player at origin and cargo far away near max tether fire range
    sim.player.position = { x: 0, y: 0, z: 0 };
    sim.player.velocity = { x: 0, y: 0, z: 0 };
    cargo.position = { x: 8.0, y: 0, z: 0 }; // deltaLength = 8.0 - 2.2 = 5.8m (unclamped force would be >208N)
    cargo.velocity = { x: 0, y: 0, z: 0 };

    const dt = 1 / 60;
    sim.update(dt, dummyInput);

    // Calculate applied acceleration and implied force
    const appliedDeltaV = Math.abs(cargo.velocity.x);
    const impliedForce = (appliedDeltaV * cargo.mass) / dt;

    expect(impliedForce).toBeLessThanOrEqual(95.0 + 0.1);
  });

  it('smoothly attenuates boost velocity without instant deceleration cliff', () => {
    const sim = new GameSimulation('normal');
    sim.phase = 'match';

    // Simulate tug actively boosting
    sim.player.position = { x: 0, y: 0, z: 0 };
    sim.player.velocity = { x: BOOST_TUNING.speed, y: 0, z: 0 };
    sim.player.boostActiveTime = 0.005; // Will expire on next tick
    sim.player.boostCooldown = BOOST_TUNING.cooldown;

    const dt = 1 / 60;
    sim.update(dt, dummyInput);

    // Boost should now be expired
    expect(sim.player.boostActiveTime).toBeLessThanOrEqual(0);

    // Speed should coast down smoothly via drag (~0.90 factor), NOT instantly truncate to 8.0 m/s
    const speedAfterBoostExpiry = Math.hypot(sim.player.velocity.x, sim.player.velocity.z);
    expect(speedAfterBoostExpiry).toBeGreaterThan(TUG_TUNING.maxSpeedUnloaded);
    expect(speedAfterBoostExpiry).toBeLessThanOrEqual(BOOST_TUNING.speed);
  });

  it('resolves contested tug-of-war via boost overdrive snap', () => {
    const sim = new GameSimulation('normal');
    sim.phase = 'match';

    const cargo = sim.cargos[0];
    cargo.position = { x: 0, y: 0, z: 0 };
    cargo.velocity = { x: 0, y: 0, z: 0 };

    // Both Player and AI latch onto the same cargo pod
    sim.player.position = { x: -3.5, y: 0, z: 0 };
    sim.player.tetherTargetId = cargo.id;
    cargo.tetheredByPlayer = true;

    sim.ai.position = { x: 3.5, y: 0, z: 0 };
    sim.ai.tetherTargetId = cargo.id;
    cargo.tetheredByAI = true;

    // Player activates boost while contested
    sim.player.boostActiveTime = BOOST_TUNING.duration;

    // Simulate ticks to allow boost overdrive to build strain and snap
    for (let i = 0; i < 20; i++) {
      sim.update(1 / 60, dummyInput);
      if (!cargo.tetheredByAI) break;
    }

    // AI tether should be snapped, while player retains cargo
    expect(cargo.tetheredByAI).toBe(false);
    expect(sim.ai.tetherTargetId).toBeNull();
    expect(cargo.tetheredByPlayer).toBe(true);
    expect(sim.player.tetherTargetId).toBe(cargo.id);
  });

  it('guides AI towing destination deep into the bay (x = 25.5) so cargo crosses the scoring plane (x >= 19.5)', () => {
    const sim = new GameSimulation('veteran');
    sim.phase = 'match';

    const cargo = sim.cargos[0];
    sim.ai.tetherTargetId = cargo.id;
    cargo.tetheredByAI = true;

    // Place AI and cargo near the eastern bay entrance
    sim.ai.position = { x: 19.0, y: 0, z: 0 };
    sim.ai.velocity = { x: 3.0, y: 0, z: 0 };
    sim.ai.heading = 0; // facing +X toward the bay

    cargo.position = { x: 17.5, y: 0, z: 0 };
    cargo.velocity = { x: 2.0, y: 0, z: 0 };

    // Update simulation
    let scoredOrCrossed = false;
    for (let i = 0; i < 90; i++) {
      sim.update(1 / 60, dummyInput);
      if (cargo.position.x >= ARENA_TUNING.bayTriggerXOffset || cargo.scoringState === 'scoringAI' || sim.ai.score > 0) {
        scoredOrCrossed = true;
        break;
      }
    }

    expect(scoredOrCrossed).toBe(true);
  });
});
