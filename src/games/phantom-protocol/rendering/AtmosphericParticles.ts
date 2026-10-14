import * as THREE from 'three';

/**
 * Creates an atmospheric particle dust / indoor penthouse air suspension system.
 * Subtle golden/cyan micro-motes floating in room spotlights.
 */
export function createAtmosphericParticles(count = 140): {
  points: THREE.Points;
  update: (elapsed: number) => void;
  dispose: () => void;
} {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3 + 0] = (Math.random() - 0.5) * 26; // X
    positions[i * 3 + 1] = Math.random() * 3.5 + 0.2;  // Y
    positions[i * 3 + 2] = (Math.random() - 0.5) * 22; // Z
    speeds[i] = 0.05 + Math.random() * 0.12;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  // Particle canvas texture (soft glowing circle)
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 32;
  pCanvas.height = 32;
  const pCtx = pCanvas.getContext('2d')!;
  const radGrad = pCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
  radGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  radGrad.addColorStop(0.3, 'rgba(200, 240, 255, 0.7)');
  radGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  pCtx.fillStyle = radGrad;
  pCtx.fillRect(0, 0, 32, 32);
  const pTex = new THREE.CanvasTexture(pCanvas);

  const material = new THREE.PointsMaterial({
    size: 0.14,
    map: pTex,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geometry, material);

  const update = (elapsed: number) => {
    const pos = geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] -= speeds[i] * 0.008;
      pos[i * 3 + 0] += Math.sin(elapsed * 0.5 + i) * 0.003;
      if (pos[i * 3 + 1] < 0.1) {
        pos[i * 3 + 1] = 3.6;
      }
    }
    geometry.attributes.position.needsUpdate = true;
  };

  const dispose = () => {
    geometry.dispose();
    material.dispose();
    pTex.dispose();
  };

  return { points, update, dispose };
}
