import { IslandCollider, ProjectileRuntime, Vec3 } from '../../types/game';
import { Ship } from './Ship';
import { DamageSystem } from './DamageSystem';
import { audioSystem } from './AudioSystem';
import { v3Dist, v3Sub } from '../../utils/math';

export class CollisionSystem {
  /**
   * Test and resolve ship collision with island colliders
   */
  public static resolveShipTerrainCollisions(ship: Ship, colliders: IslandCollider[]) {
    if (!ship.alive) return;

    for (const col of colliders) {
      if (col.type === 'cylinder') {
        const dx = ship.position.x - col.center.x;
        const dz = ship.position.z - col.center.z;
        const distXZ = Math.sqrt(dx * dx + dz * dz);
        const minDist = col.radius + ship.radius;

        const halfHeight = (col.height ?? 50) / 2;
        const dy = Math.abs(ship.position.y - col.center.y);

        if (distXZ < minDist && dy < halfHeight + ship.radius) {
          // Push out horizontally
          const overlap = minDist - distXZ;
          const nx = distXZ > 0.001 ? dx / distXZ : 1;
          const nz = distXZ > 0.001 ? dz / distXZ : 0;

          ship.position.x += nx * overlap;
          ship.position.z += nz * overlap;

          // Damp velocity and bounce outward into external impulse velocity
          const dot = ship.velocity.x * nx + ship.velocity.z * nz;
          if (dot < 0) {
            const bounceImpulseX = -dot * 1.5 * nx;
            const bounceImpulseZ = -dot * 1.5 * nz;
            ship.velocity.x += bounceImpulseX;
            ship.velocity.z += bounceImpulseZ;
            ship.impulseVelocity.x += bounceImpulseX;
            ship.impulseVelocity.z += bounceImpulseZ;
          }

          // Reduce throttle on severe impact
          if (ship.getSpeed() > 7) {
            ship.throttle *= 0.5;
            audioSystem.playImpact(false);
          }
        }
      }
    }
  }

  /**
   * Test and resolve collision between two ships (ramming)
   */
  public static resolveShipShipCollision(
    shipA: Ship,
    shipB: Ship,
    onRam?: (dmgA: number, dmgB: number) => void
  ) {
    if (!shipA.alive || !shipB.alive) return;

    const dx = shipB.position.x - shipA.position.x;
    const dy = shipB.position.y - shipA.position.y;
    const dz = shipB.position.z - shipA.position.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const minDist = shipA.radius + shipB.radius;

    if (dist < minDist) {
      // Overlap normal
      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : 0;
      const nz = dist > 0.001 ? dz / dist : 1;
      const overlap = minDist - dist;

      // Push apart
      shipA.position.x -= nx * overlap * 0.5;
      shipA.position.y -= ny * overlap * 0.5;
      shipA.position.z -= nz * overlap * 0.5;

      shipB.position.x += nx * overlap * 0.5;
      shipB.position.y += ny * overlap * 0.5;
      shipB.position.z += nz * overlap * 0.5;

      // Relative speed
      const relVel = v3Sub(shipA.velocity, shipB.velocity);
      const relSpeed = Math.sqrt(relVel.x * relVel.x + relVel.y * relVel.y + relVel.z * relVel.z);

      // Rebound impulse
      if (relSpeed > 2.0) {
        const bounceForce = Math.min(12, relSpeed * 0.7);
        shipA.impulseVelocity.x -= nx * bounceForce;
        shipA.impulseVelocity.z -= nz * bounceForce;
        shipB.impulseVelocity.x += nx * bounceForce;
        shipB.impulseVelocity.z += nz * bounceForce;
      }

      if (shipA.ramCooldown <= 0 && shipB.ramCooldown <= 0 && relSpeed > 5.5) {
        const { damageA, damageB } = DamageSystem.resolveRammingDamage(shipA, shipB, relSpeed);
        shipA.takeDamage(damageA);
        shipB.takeDamage(damageB);
        shipA.ramCooldown = 1.2;
        shipB.ramCooldown = 1.2;

        audioSystem.playImpact(true);
        if (onRam) onRam(damageA, damageB);
      }
    }
  }

  /**
   * Check if projectile point is inside any terrain collider
   */
  public static isPointInTerrain(pos: Vec3, colliders: IslandCollider[]): boolean {
    for (const col of colliders) {
      if (col.type === 'cylinder') {
        const dx = pos.x - col.center.x;
        const dz = pos.z - col.center.z;
        const distSq = dx * dx + dz * dz;
        const halfHeight = (col.height ?? 50) / 2;
        const dy = Math.abs(pos.y - col.center.y);

        if (distSq < col.radius * col.radius && dy < halfHeight) {
          return true;
        }
      }
    }
    return false;
  }
}
