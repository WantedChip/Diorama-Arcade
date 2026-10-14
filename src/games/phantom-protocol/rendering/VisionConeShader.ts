import * as THREE from 'three';
import { WallSegment } from '../types/game';

/**
 * 2D Raycast-Occluded Volumetric Vision Cone Shader
 * Implements dynamic obstacle shadowing, soft penumbra falloff,
 * procedural particulate dust motes, and awareness-driven color transitions.
 */

const visionConeVertexShader = /* glsl */ `
varying vec3 vWorldPosition;
varying vec2 vUv;
varying float vHeightGradient;

void main() {
  vUv = uv;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPosition = worldPos.xyz;
  // Normalized height: 0.0 at floor, 1.0 at flashlight mount
  vHeightGradient = clamp((position.y - 0.03) / 0.8, 0.0, 1.0);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const visionConeFragmentShader = /* glsl */ `
uniform vec3 uConeColor;
uniform vec3 uGuardPosition;
uniform float uConeRange;
uniform float uConeAngleRad;
uniform float uAwareness; // 0.0 to 1.0
uniform float uTime;

varying vec3 vWorldPosition;
varying vec2 vUv;
varying float vHeightGradient;

// Pseudo-random hash
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

// 2D Simplex/Perlin-style value noise for volumetric dust motes
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  // Distance from guard origin on XZ plane
  vec2 guardToFrag = vWorldPosition.xz - uGuardPosition.xz;
  float dist = length(guardToFrag);
  float normDist = clamp(dist / max(uConeRange, 0.001), 0.0, 1.0);

  // Radial distance falloff: bright near guard, soft penumbra at perimeter
  float distFalloff = smoothstep(1.0, 0.12, normDist);

  // Volumetric beam height falloff (denser near floor, atmospheric near lamp)
  float heightFade = mix(0.55, 0.22, vHeightGradient);

  // Animated dust motes in light shaft
  vec2 noiseCoord = vWorldPosition.xz * 1.6 + vec2(uTime * 0.12, uTime * 0.08);
  float dust = noise(noiseCoord) * 0.35 + 0.65;

  // Pulse effect when guard awareness is high (> 70%)
  float pulse = 1.0;
  if (uAwareness > 0.7) {
    pulse += sin(uTime * 14.0) * 0.25 * ((uAwareness - 0.7) / 0.3);
  }

  float finalAlpha = distFalloff * heightFade * dust * pulse * 0.68;

  // Dynamic color grade based on awareness: Cyan -> Amber -> Crimson
  vec3 finalColor = uConeColor;
  if (uAwareness > 0.7) {
    // Transition to crimson
    finalColor = mix(uConeColor, vec3(0.95, 0.12, 0.18), (uAwareness - 0.7) / 0.3);
  } else if (uAwareness > 0.35) {
    // Transition to amber
    finalColor = mix(uConeColor, vec3(0.96, 0.62, 0.07), (uAwareness - 0.35) / 0.35);
  }

  gl_FragColor = vec4(finalColor, finalAlpha);
}
`;

export function createVisionConeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: visionConeVertexShader,
    fragmentShader: visionConeFragmentShader,
    uniforms: {
      uConeColor: { value: new THREE.Color(0x00f0ff) },
      uGuardPosition: { value: new THREE.Vector3() },
      uConeRange: { value: 8.0 },
      uConeAngleRad: { value: (55 * Math.PI) / 180 },
      uAwareness: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
}

/**
 * Calculates 2D ray intersection with a line segment
 */
function raySegmentIntersect(
  ox: number, oz: number,
  dx: number, dz: number,
  x1: number, z1: number,
  x2: number, z2: number
): number | null {
  const v1x = ox - x1;
  const v1z = oz - z1;
  const v2x = x2 - x1;
  const v2z = z2 - z1;
  const v3x = -dz;
  const v3z = dx;

  const dot = v2x * v3x + v2z * v3z;
  if (Math.abs(dot) < 0.000001) return null;

  const t1 = (v2x * v1z - v2z * v1x) / dot;
  const t2 = (v1x * v3x + v1z * v3z) / dot;

  if (t1 >= 0 && t2 >= 0 && t2 <= 1) {
    return t1;
  }
  return null;
}

/**
 * Builds a dynamic 2D raycast-occluded polygonal wedge & volumetric BufferGeometry
 * that stops cleanly at solid walls.
 */
export function buildOccludedConeGeometry(
  guardPos: { x: number; z: number },
  rotationY: number,
  coneAngleRad: number,
  coneRange: number,
  walls: readonly WallSegment[],
  existingGeometry?: THREE.BufferGeometry
): THREE.BufferGeometry {
  const rayCount = 48;
  const halfAngle = coneAngleRad / 2;
  const startAngle = rotationY - halfAngle;
  const step = coneAngleRad / rayCount;

  const points: { x: number; z: number }[] = [];

  for (let i = 0; i <= rayCount; i++) {
    const angle = startAngle + i * step;
    const rayDirX = Math.sin(angle);
    const rayDirZ = Math.cos(angle);
    let hitDist = coneRange;

    // Raycast against all solid non-glass walls
    for (const wall of walls) {
      if (wall.isGlass) continue; // Glass allows vision through!
      const d = raySegmentIntersect(
        guardPos.x, guardPos.z,
        rayDirX, rayDirZ,
        wall.x1, wall.z1,
        wall.x2, wall.z2
      );
      if (d !== null && d < hitDist) {
        hitDist = d;
      }
    }

    points.push({
      x: guardPos.x + rayDirX * hitDist,
      z: guardPos.z + rayDirZ * hitDist,
    });
  }

  // Construct vertices for:
  // 1. Floor fan triangles (y = 0.03)
  // 2. 3D Volumetric light shaft connecting flashlight mount (y = 0.82) to floor perimeter
  const vertices: number[] = [];
  const uvs: number[] = [];

  const lampY = 0.82;
  const floorY = 0.03;

  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];

    // Floor triangle: Guard -> Point[i] -> Point[i+1]
    vertices.push(guardPos.x, floorY, guardPos.z);
    vertices.push(p1.x, floorY, p1.z);
    vertices.push(p2.x, floorY, p2.z);

    uvs.push(0.5, 0.0);
    uvs.push(0.0, 1.0);
    uvs.push(1.0, 1.0);

    // Volumetric light shaft quad (two triangles) from flashlight lamp down to perimeter
    // Triangle A: Lamp -> P1 -> P2
    vertices.push(guardPos.x, lampY, guardPos.z);
    vertices.push(p1.x, floorY, p1.z);
    vertices.push(p2.x, floorY, p2.z);

    uvs.push(0.5, 0.0);
    uvs.push(0.0, 1.0);
    uvs.push(1.0, 1.0);
  }

  const geometry = existingGeometry ?? new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();

  return geometry;
}
