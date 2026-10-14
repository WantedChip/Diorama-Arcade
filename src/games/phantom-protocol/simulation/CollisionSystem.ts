import { Vec2, Vec3, WallSegment, FloorZone, SurfaceMaterial, RoomZone } from '../types/game';
import { WALLS, FLOOR_ZONES, ROOMS } from '../level/levelData';

export class CollisionSystem {
  private walls: WallSegment[] = WALLS;
  private floors: FloorZone[] = FLOOR_ZONES;
  private rooms: RoomZone[] = ROOMS;

  constructor(walls?: WallSegment[], floors?: FloorZone[], rooms?: RoomZone[]) {
    if (walls) this.walls = walls;
    if (floors) this.floors = floors;
    if (rooms) this.rooms = rooms;
  }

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

  public getWalls(): readonly WallSegment[] {
    return this.walls;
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

  /**
   * Find nearest wall intersection along a 2D line segment
   */
  public findRayIntersection(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    includeGlass = false
  ): { hit: boolean; x: number; z: number; distFraction: number; wall: WallSegment } | null {
    let closestT = 1.0;
    let hitResult: { hit: boolean; x: number; z: number; distFraction: number; wall: WallSegment } | null = null;

    for (const wall of this.walls) {
      if (!includeGlass && wall.isGlass) continue;
      const inter = this.getSegmentIntersection(x1, z1, x2, z2, wall.x1, wall.z1, wall.x2, wall.z2);
      if (inter && inter.t < closestT) {
        closestT = inter.t;
        hitResult = {
          hit: true,
          x: inter.x,
          z: inter.z,
          distFraction: inter.t,
          wall,
        };
      }
    }

    return hitResult;
  }

  /**
   * Clamps a line trajectory (e.g. coin throw) so it stops cleanly before any intersecting wall
   */
  public clampTrajectoryToObstacle(
    fromX: number,
    fromZ: number,
    toX: number,
    toZ: number,
    cushion = 0.4
  ): Vec2 & { hit: boolean } {
    const hit = this.findRayIntersection(fromX, fromZ, toX, toZ, false);
    if (!hit) {
      return { x: toX, z: toZ, hit: false };
    }

    const dx = toX - fromX;
    const dz = toZ - fromZ;
    const fullDist = Math.hypot(dx, dz);
    if (fullDist < 0.001) return { x: fromX, z: fromZ, hit: true };

    const dirX = dx / fullDist;
    const dirZ = dz / fullDist;
    const hitDist = fullDist * hit.distFraction;
    const clampedDist = Math.max(0.1, hitDist - cushion);

    return {
      x: fromX + dirX * clampedDist,
      z: fromZ + dirZ * clampedDist,
      hit: true,
    };
  }

  private getSegmentIntersection(
    p1x: number, p1z: number, p2x: number, p2z: number,
    p3x: number, p3z: number, p4x: number, p4z: number
  ): { x: number; z: number; t: number } | null {
    const denom = (p4z - p3z) * (p2x - p1x) - (p4x - p3x) * (p2z - p1z);
    if (Math.abs(denom) < 0.000001) return null;

    const t = ((p4x - p3x) * (p1z - p3z) - (p4z - p3z) * (p1x - p3x)) / denom;
    const u = ((p2x - p1x) * (p1z - p3z) - (p2z - p1z) * (p1x - p3x)) / denom;

    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return {
        x: p1x + t * (p2x - p1x),
        z: p1z + t * (p2z - p1z),
        t,
      };
    }
    return null;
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
