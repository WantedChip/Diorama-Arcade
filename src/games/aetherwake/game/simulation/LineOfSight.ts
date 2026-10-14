import { CloudVolume, IslandCollider, Vec3 } from '../../types/game';
import { v3Dist, v3Sub } from '../../utils/math';

export class LineOfSightSystem {
  /**
   * Check if a 3D ray segment from A to B intersects any island cylinder collider
   */
  public static hasLineOfSight(
    posA: Vec3,
    posB: Vec3,
    colliders: IslandCollider[]
  ): boolean {
    const rayDirX = posB.x - posA.x;
    const rayDirZ = posB.z - posA.z;
    const distXZ = Math.sqrt(rayDirX * rayDirX + rayDirZ * rayDirZ);
    if (distXZ < 0.1) return true;

    const dirX = rayDirX / distXZ;
    const dirZ = rayDirZ / distXZ;

    for (const col of colliders) {
      if (col.type === 'cylinder') {
        // Test 2D ray-circle intersection in XZ plane
        const ocX = posA.x - col.center.x;
        const ocZ = posA.z - col.center.z;

        const b = ocX * dirX + ocZ * dirZ;
        const c = ocX * ocX + ocZ * ocZ - col.radius * col.radius;
        const discriminant = b * b - c;

        if (discriminant > 0) {
          const sqrtDisc = Math.sqrt(discriminant);
          const t1 = -b - sqrtDisc;
          const t2 = -b + sqrtDisc;

          // Check if intersection occurs along the segment (0 <= t <= distXZ)
          if ((t1 >= 0 && t1 <= distXZ) || (t2 >= 0 && t2 <= distXZ) || (t1 < 0 && t2 > distXZ)) {
            // Check vertical overlap at intersection point
            const tMid = Math.max(0, Math.min(distXZ, (t1 + t2) / 2));
            const hitY = posA.y + (posB.y - posA.y) * (tMid / distXZ);
            const halfHeight = (col.height ?? 50) / 2;

            if (Math.abs(hitY - col.center.y) < halfHeight) {
              return false; // Line of sight is blocked by island!
            }
          }
        }
      }
    }

    return true;
  }

  /**
   * Test if a 3D position is inside any cloud volume
   */
  public static isPositionInCloud(pos: Vec3, clouds: CloudVolume[]): boolean {
    for (const cloud of clouds) {
      const dist = v3Dist(pos, cloud.position);
      if (dist < cloud.radius) {
        return true;
      }
    }
    return false;
  }
}
