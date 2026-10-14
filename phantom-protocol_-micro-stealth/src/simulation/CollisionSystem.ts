import { Vec2, Vec3, WallSegment, FloorZone, SurfaceMaterial, RoomZone } from '../types/game';
import { WALLS, FLOOR_ZONES, ROOMS } from '../level/levelData';

export class CollisionSystem {
  private walls: WallSegment[] = WALLS;
  private floors: FloorZone[] = FLOOR_ZONES;
  private rooms: RoomZone[] = ROOMS;

  public setLevelData(walls: WallSegment[], floors: FloorZone[], rooms: RoomZone[]) {
    this.walls = walls;
    this.floors = floors;
    this.rooms = rooms;
  }

  /**
   * Distance between a point and a line segment
   */
  public static pointToSegmentDistance(
    px: number,
    pz: number,
    x1: number,
    z1: number,
    x2: number,
    z2: number
  ): { dist: number; closestX: number; closestZ: number } {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const lengthSq = dx * dx + dz * dz;

    if (lengthSq === 0) {
      const d = Math.hypot(px - x1, pz - z1);
      return { dist: d, closestX: x1, closestZ: z1 };
    }

    // Projection parameter t
    let t = ((px - x1) * dx + (pz - z1) * dz) / lengthSq;
    t = Math.max(0, Math.min(1, t));

    const closestX = x1 + t * dx;
    const closestZ = z1 + t * dz;
    const dist = Math.hypot(px - closestX, pz - closestZ);

    return { dist, closestX, closestZ };
  }

  /**
   * Resolve circle collision against all solid walls
   */
  public resolveCircleCollision(pos: Vec2, radius: number): Vec2 {
    const resolved = { x: pos.x, z: pos.z };

    // Run 2 iterations for clean corner resolution
    for (let iter = 0; iter < 2; iter++) {
      for (const wall of this.walls) {
        const thickness = wall.thickness || 0.3;
        const effectiveRadius = radius + thickness * 0.5;

        const { dist, closestX, closestZ } = CollisionSystem.pointToSegmentDistance(
          resolved.x,
          resolved.z,
          wall.x1,
          wall.z1,
          wall.x2,
          wall.z2
        );

        if (dist < effectiveRadius) {
          const overlap = effectiveRadius - dist;
          if (dist > 0.0001) {
            const nx = (resolved.x - closestX) / dist;
            const nz = (resolved.z - closestZ) / dist;
            resolved.x += nx * overlap;
            resolved.z += nz * overlap;
          } else {
            // Push perpendicular to segment
            const segDx = wall.x2 - wall.x1;
            const segDz = wall.z2 - wall.z1;
            const len = Math.hypot(segDx, segDz);
            const perpX = -segDz / (len || 1);
            const perpZ = segDx / (len || 1);
            resolved.x += perpX * overlap;
            resolved.z += perpZ * overlap;
          }
        }
      }
    }

    return resolved;
  }

  /**
   * Check if line between p1 and p2 intersects any solid non-glass wall
   */
  public hasLineOfSight(x1: number, z1: number, x2: number, z2: number): boolean {
    for (const wall of this.walls) {
      if (wall.isGlass) continue; // Glass allows line of sight!
      if (this.segmentsIntersect(x1, z1, x2, z2, wall.x1, wall.z1, wall.x2, wall.z2)) {
        return false;
      }
    }
    return true;
  }

  private segmentsIntersect(
    a1x: number,
    a1z: number,
    a2x: number,
    a2z: number,
    b1x: number,
    b1z: number,
    b2x: number,
    b2z: number
  ): boolean {
    const ccw = (px: number, pz: number, qx: number, qz: number, rx: number, rz: number) => {
      return (rz - pz) * (qx - px) > (qz - pz) * (rx - px);
    };

    return (
      ccw(a1x, a1z, b1x, b1z, b2x, b2z) !== ccw(a2x, a2z, b1x, b1z, b2x, b2z) &&
      ccw(a1x, a1z, a2x, a2z, b1x, b1z) !== ccw(a1x, a1z, a2x, a2z, b2x, b2z)
    );
  }

  /**
   * Determine floor surface type at a given position
   */
  public getSurfaceAt(x: number, z: number): SurfaceMaterial {
    for (const zone of this.floors) {
      const halfW = zone.width / 2;
      const halfD = zone.depth / 2;
      if (
        x >= zone.x - halfW &&
        x <= zone.x + halfW &&
        z >= zone.z - halfD &&
        z <= zone.z + halfD
      ) {
        return zone.surface;
      }
    }
    return 'metal';
  }

  /**
   * Find RoomZone containing the position
   */
  public getRoomAt(x: number, z: number): RoomZone | null {
    for (const zone of this.floors) {
      const halfW = zone.width / 2;
      const halfD = zone.depth / 2;
      if (
        x >= zone.x - halfW &&
        x <= zone.x + halfW &&
        z >= zone.z - halfD &&
        z <= zone.z + halfD
      ) {
        const room = this.rooms.find((r) => r.id === zone.roomId);
        if (room) return room;
      }
    }
    return null;
  }
}
