import { CHARGE_TUNING, MECH_TUNING, STOMP_TUNING } from '../config/tuning';
import { Mech } from './Mech';

export interface CollisionEvent {
  type: 'charge_hit' | 'shield_reflect' | 'stomp_hit' | 'push';
  sourceId: string;
  targetId: string;
  position: { x: number; y: number; z: number };
  intensity: number;
}

export class CollisionSystem {
  public static resolveMechCollisions(mechs: Mech[], onEvent?: (event: CollisionEvent) => void) {
    const activeMechs = mechs.filter(m => !m.data.eliminated && m.data.state !== 'falling');

    for (let i = 0; i < activeMechs.length; i++) {
      for (let j = i + 1; j < activeMechs.length; j++) {
        const a = activeMechs[i];
        const b = activeMechs[j];

        const dx = b.data.position.x - a.data.position.x;
        const dz = b.data.position.z - a.data.position.z;
        const dist = Math.hypot(dx, dz);
        const minDist = MECH_TUNING.radius * 2;

        if (dist < minDist && dist > 0.0001) {
          const overlap = minDist - dist;
          const nx = dx / dist;
          const nz = dz / dist;

          // Separation to prevent sticking
          a.data.position.x -= nx * overlap * 0.5;
          a.data.position.z -= nz * overlap * 0.5;
          b.data.position.x += nx * overlap * 0.5;
          b.data.position.z += nz * overlap * 0.5;

          const aIsCharging = a.data.state === 'charging' && a.data.abilities.charge.windupRemaining <= 0;
          const bIsCharging = b.data.state === 'charging' && b.data.abilities.charge.windupRemaining <= 0;
          const aIsShielding = a.data.state === 'shielding' && a.data.abilities.shield.windupRemaining <= 0;
          const bIsShielding = b.data.state === 'shielding' && b.data.abilities.shield.windupRemaining <= 0;

          // Charge vs Shield or Target
          if (aIsCharging && !bIsCharging) {
            CollisionSystem.resolveChargeHit(a, b, nx, nz, bIsShielding, onEvent);
          } else if (bIsCharging && !aIsCharging) {
            CollisionSystem.resolveChargeHit(b, a, -nx, -nz, aIsShielding, onEvent);
          } else if (aIsCharging && bIsCharging) {
            // Head-on clash! Both bounce back hard
            a.applyKnockback(-nx * 12, -nz * 12, true);
            b.applyKnockback(nx * 12, nz * 12, true);
            onEvent?.({
              type: 'charge_hit',
              sourceId: a.data.id,
              targetId: b.data.id,
              position: {
                x: (a.data.position.x + b.data.position.x) / 2,
                y: 0.5,
                z: (a.data.position.z + b.data.position.z) / 2,
              },
              intensity: 1.5,
            });
          } else {
            // Standard sumo push
            const relativeVx = b.data.velocity.x - a.data.velocity.x;
            const relativeVz = b.data.velocity.z - a.data.velocity.z;
            const velAlongNormal = relativeVx * nx + relativeVz * nz;

            if (velAlongNormal < 0) {
              const impulseMag = -(1 + 0.6) * velAlongNormal / 2;
              a.data.velocity.x -= nx * impulseMag;
              a.data.velocity.z -= nz * impulseMag;
              b.data.velocity.x += nx * impulseMag;
              b.data.velocity.z += nz * impulseMag;

              // Small push impulse
              a.data.velocity.x -= nx * 1.5;
              a.data.velocity.z -= nz * 1.5;
              b.data.velocity.x += nx * 1.5;
              b.data.velocity.z += nz * 1.5;
            }
          }
        }
      }
    }
  }

  private static resolveChargeHit(
    charger: Mech,
    target: Mech,
    nx: number,
    nz: number,
    targetShielding: boolean,
    onEvent?: (event: CollisionEvent) => void
  ) {
    const hitPos = {
      x: (charger.data.position.x + target.data.position.x) / 2,
      y: 0.6,
      z: (charger.data.position.z + target.data.position.z) / 2,
    };

    if (targetShielding) {
      // PARRY / REFLECT!
      // Charger gets thrown backwards hard
      charger.applyKnockback(-nx * CHARGE_TUNING.reflectedKnockback, -nz * CHARGE_TUNING.reflectedKnockback, true);
      // Target remains mostly stable, counts parry
      target.data.parries++;
      target.data.abilities.shield.isActive = false;
      target.data.abilities.shield.cooldownRemaining = 2.6; // cooldownAfterReflect
      target.data.state = 'active';

      onEvent?.({
        type: 'shield_reflect',
        sourceId: target.data.id,
        targetId: charger.data.id,
        position: hitPos,
        intensity: 2.0,
      });
    } else {
      // Normal hit
      target.applyKnockback(nx * CHARGE_TUNING.knockbackImpulse, nz * CHARGE_TUNING.knockbackImpulse);
      charger.applyKnockback(-nx * CHARGE_TUNING.selfRecoilOnHit, -nz * CHARGE_TUNING.selfRecoilOnHit);

      // Charger finished attack cleanly
      charger.data.abilities.charge.isActive = false;
      charger.data.abilities.charge.activeTime = 0;
      charger.data.state = 'active';

      onEvent?.({
        type: 'charge_hit',
        sourceId: charger.data.id,
        targetId: target.data.id,
        position: hitPos,
        intensity: 1.0,
      });
    }
  }

  public static resolveStompShockwave(stomper: Mech, allMechs: Mech[], onEvent?: (event: CollisionEvent) => void) {
    const center = stomper.data.position;
    stomper.data.stomps++;

    onEvent?.({
      type: 'stomp_hit',
      sourceId: stomper.data.id,
      targetId: 'arena',
      position: { x: center.x, y: 0.2, z: center.z },
      intensity: 1.2,
    });

    for (const target of allMechs) {
      if (target === stomper || target.data.eliminated || target.data.state === 'falling') continue;

      const dx = target.data.position.x - center.x;
      const dz = target.data.position.z - center.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= STOMP_TUNING.radius && dist > 0.001) {
        const nx = dx / dist;
        const nz = dz / dist;
        let impulse = STOMP_TUNING.knockbackImpulse;

        if (target.data.state === 'shielding') {
          impulse *= (1 - STOMP_TUNING.shieldReduction);
        }

        target.applyKnockback(nx * impulse, nz * impulse);
      }
    }
  }
}
