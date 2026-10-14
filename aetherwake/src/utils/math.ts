import { Vec3 } from '../types/game';

export function v3(x = 0, y = 0, z = 0): Vec3 {
  return { x, y, z };
}

export function v3Clone(v: Vec3): Vec3 {
  return { x: v.x, y: v.y, z: v.z };
}

export function v3Add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function v3Sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function v3Scale(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

export function v3Length(v: Vec3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

export function v3LengthSq(v: Vec3): number {
  return v.x * v.x + v.y * v.y + v.z * v.z;
}

export function v3Dist(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function v3DistXZ(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

export function v3Normalize(v: Vec3): Vec3 {
  const len = v3Length(v);
  if (len < 0.00001) return { x: 0, y: 0, z: 0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function v3Lerp(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

export function v3Dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Normalize degree to [0, 360) */
export function normalizeDeg360(deg: number): number {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

/** Normalize degree to [-180, 180) */
export function normalizeDeg180(deg: number): number {
  let d = (deg + 180) % 360;
  if (d < 0) d += 360;
  return d - 180;
}

/**
 * Calculates relative bearing in degrees [0, 360) from ship heading.
 * 0° = direct ahead (bow), 90° = starboard, 180° = stern (engine), 270° = port.
 *
 * In Three.js:
 * Ship heading yaw is around Y.
 * Forward vector at yaw=0 is (0, 0, -1) or depending on orientation.
 * If ship forward direction vector is forwardDir:
 */
export function getRelativeBearingDeg(
  shipPos: Vec3,
  shipYawRad: number,
  targetPos: Vec3
): number {
  // Ship forward and starboard vectors in XZ plane
  const forwardX = -Math.sin(shipYawRad);
  const forwardZ = -Math.cos(shipYawRad);
  const starboardX = Math.cos(shipYawRad);
  const starboardZ = -Math.sin(shipYawRad);

  // Target vector from ship in XZ
  const toTargetX = targetPos.x - shipPos.x;
  const toTargetZ = targetPos.z - shipPos.z;
  const toLen = Math.sqrt(toTargetX * toTargetX + toTargetZ * toTargetZ);
  if (toLen < 0.001) return 0;

  const nx = toTargetX / toLen;
  const nz = toTargetZ / toLen;

  // Projection onto forward and starboard axes
  const dotForward = forwardX * nx + forwardZ * nz;
  const dotStarboard = starboardX * nx + starboardZ * nz;

  // Bearing in degrees [0, 360) clockwise from bow
  const angleRad = Math.atan2(dotStarboard, dotForward);
  return normalizeDeg360(radToDeg(angleRad));
}

/**
 * Check if bearing is within arcStartDeg to arcEndDeg
 */
export function isBearingInArc(
  bearingDeg: number,
  arcStartDeg: number,
  arcEndDeg: number
): boolean {
  const normBearing = normalizeDeg360(bearingDeg);
  const start = normalizeDeg360(arcStartDeg);
  const end = normalizeDeg360(arcEndDeg);

  if (start <= end) {
    return normBearing >= start && normBearing <= end;
  } else {
    // Crosses 0/360 wrap
    return normBearing >= start || normBearing <= end;
  }
}

/**
 * Predict lead point for shooting a moving target
 */
export function estimateLeadPoint(
  targetPos: Vec3,
  targetVel: Vec3,
  shooterPos: Vec3,
  projectileSpeed: number,
  errorDeg = 0
): Vec3 {
  const dist = v3Dist(targetPos, shooterPos);
  const travelTime = dist / Math.max(10, projectileSpeed);
  const leadPos = v3Add(targetPos, v3Scale(targetVel, travelTime));

  if (errorDeg !== 0) {
    const errorRad = degToRad(errorDeg);
    const randomAngle = Math.random() * Math.PI * 2;
    const errorDist = Math.tan(errorRad) * dist * (0.5 + Math.random() * 0.5);
    leadPos.x += Math.cos(randomAngle) * errorDist;
    leadPos.z += Math.sin(randomAngle) * errorDist;
    leadPos.y += (Math.random() - 0.5) * errorDist * 0.5;
  }

  return leadPos;
}
