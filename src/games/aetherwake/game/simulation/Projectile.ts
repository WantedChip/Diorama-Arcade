import { ProjectileRuntime, Vec3 } from '../../types/game';
import { v3Clone } from '../../utils/math';

export class ProjectileSystem {
  public static updateProjectile(p: ProjectileRuntime, dt: number, gravity = 3.2) {
    if (!p.active) return;

    p.position.x += p.velocity.x * dt;
    p.position.y += p.velocity.y * dt;
    p.position.z += p.velocity.z * dt;

    // Apply gravity
    p.velocity.y -= (p.isHarpoon ? 1.5 : gravity) * dt;

    p.lifetime += dt;
    if (p.lifetime >= p.maxLifetime || p.position.y <= 1.0) {
      p.active = false;
    }
  }

  public static spawnBroadsideVolley(
    owner: { id: string; position: Vec3; velocity: Vec3; yaw: number },
    side: 'port' | 'starboard',
    options: {
      projectileSpeed: number;
      damage: number;
      spreadDeg: number;
      shotsCount: number;
      color?: string;
    }
  ): ProjectileRuntime[] {
    const projectiles: ProjectileRuntime[] = [];

    // In Three.js with rotation.y = yaw:
    // Forward vector (-Z local) = (-sin(yaw), 0, -cos(yaw))
    // Starboard vector (+X local) = (cos(yaw), 0, -sin(yaw))
    // Port vector (-X local) = (-cos(yaw), 0, sin(yaw))
    const fwd = { x: -Math.sin(owner.yaw), z: -Math.cos(owner.yaw) };
    const sideVector = side === 'starboard'
      ? { x: Math.cos(owner.yaw), z: -Math.sin(owner.yaw) }
      : { x: -Math.cos(owner.yaw), z: Math.sin(owner.yaw) };

    const lateralDist = 2.4; // Emerges right outside broadside hull gunports

    for (let i = 0; i < options.shotsCount; i++) {
      // Angular spread in radians around broadside flank
      const spread = (Math.random() - 0.5) * ((options.spreadDeg * Math.PI) / 180);
      const cosS = Math.cos(spread);
      const sinS = Math.sin(spread);

      // Firing direction combines side vector and small forward/aft spread
      const fireDir = {
        x: sideVector.x * cosS + fwd.x * sinS,
        z: sideVector.z * cosS + fwd.z * sinS,
      };

      const speed = options.projectileSpeed * (0.97 + Math.random() * 0.06);
      const longitudinalOffset = (i - (options.shotsCount - 1) / 2) * 2.0;

      const spawnPos: Vec3 = {
        x: owner.position.x + sideVector.x * lateralDist + fwd.x * longitudinalOffset,
        y: owner.position.y + 0.4 + (Math.random() - 0.5) * 0.3,
        z: owner.position.z + sideVector.z * lateralDist + fwd.z * longitudinalOffset,
      };

      // Projectile velocity = shot direction * speed + portion of ship momentum
      const vel: Vec3 = {
        x: fireDir.x * speed + owner.velocity.x * 0.3,
        y: 1.6 + (Math.random() - 0.5) * 1.0,
        z: fireDir.z * speed + owner.velocity.z * 0.3,
      };

      projectiles.push({
        id: `proj_${Date.now()}_${Math.random()}`,
        ownerId: owner.id,
        type: 'broadside',
        position: spawnPos,
        velocity: vel,
        damage: options.damage,
        lifetime: 0,
        maxLifetime: 3.0,
        active: true,
        color: options.color || '#fbbf24',
        isHarpoon: false,
      });
    }

    return projectiles;
  }

  public static spawnHarpoon(
    owner: { id: string; position: Vec3; velocity: Vec3; yaw: number; pitch?: number },
    options: {
      projectileSpeed: number;
      damage: number;
      targetAltitude?: number;
      targetPitch?: number;
    }
  ): ProjectileRuntime {
    // Bow is aligned with ship forward vector: (-sin(yaw), 0, -cos(yaw))
    const fwd = { x: -Math.sin(owner.yaw), z: -Math.cos(owner.yaw) };
    const bowOffset = 5.2;

    const spawnPos: Vec3 = {
      x: owner.position.x + fwd.x * bowOffset,
      y: owner.position.y + 0.5,
      z: owner.position.z + fwd.z * bowOffset,
    };

    // Calculate vertical trajectory delta toward target altitude or ship pitch
    let velY = 0.8;
    if (options.targetAltitude !== undefined) {
      const deltaY = options.targetAltitude - spawnPos.y;
      const estTime = Math.max(0.4, Math.min(2.0, 75 / Math.max(20, options.projectileSpeed)));
      // With harpoon gravity = 1.5 m/s²: y(t) = y0 + vy*t - 0.75*t²
      velY = (deltaY + 0.75 * estTime * estTime) / estTime;
      velY = Math.max(-25, Math.min(25, velY));
    } else if (options.targetPitch !== undefined || owner.pitch !== undefined) {
      const pitch = options.targetPitch ?? owner.pitch ?? 0;
      velY = -Math.sin(pitch) * options.projectileSpeed + 0.8;
    }

    const vel: Vec3 = {
      x: fwd.x * options.projectileSpeed + owner.velocity.x * 0.35,
      y: velY,
      z: fwd.z * options.projectileSpeed + owner.velocity.z * 0.35,
    };

    return {
      id: `harpoon_${Date.now()}_${Math.random()}`,
      ownerId: owner.id,
      type: 'harpoon',
      position: spawnPos,
      velocity: vel,
      damage: options.damage,
      lifetime: 0,
      maxLifetime: 2.4,
      active: true,
      color: '#38bdf8',
      isHarpoon: true,
    };
  }
}
