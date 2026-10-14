import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { VisualEffect } from '../../types/game';
import { BattleSimulation } from '../../game/simulation/BattleSimulation';

interface Effects3DProps {
  sim?: BattleSimulation;
  effects?: VisualEffect[];
}

const MAX_MUZZLES = 12;
const MAX_EXPLOSIONS = 8;
const MAX_SPARKS = 16;

export const Effects3D: React.FC<Effects3DProps> = ({ sim, effects }) => {
  const muzzleMeshes = useRef<THREE.Mesh[]>([]);
  const explosionGroups = useRef<THREE.Group[]>([]);
  const explosionLights = useRef<THREE.PointLight[]>([]);
  const sparkMeshes = useRef<THREE.Mesh[]>([]);

  useFrame(() => {
    const list = sim ? sim.effects : (effects || []);

    const muzzles = list.filter((e) => e.type === 'muzzle');
    const explosions = list.filter((e) => e.type === 'explosion');
    const sparks = list.filter((e) => e.type === 'spark' || e.type === 'smoke');

    // 1. Update Muzzle Flashes
    for (let i = 0; i < MAX_MUZZLES; i++) {
      const mesh = muzzleMeshes.current[i];
      if (!mesh) continue;

      if (i < muzzles.length) {
        const fx = muzzles[i];
        const progress = Math.min(1, fx.lifetime / fx.maxLifetime);
        const opacity = Math.max(0, 1 - progress);
        const scale = (fx.scale || 1.2) * (1 + progress * 2.0);

        mesh.visible = true;
        mesh.position.set(fx.position.x, fx.position.y, fx.position.z);
        mesh.scale.set(scale, scale, scale);

        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = opacity * 0.95;
        mat.color.set(fx.color || '#fbbf24');
      } else {
        mesh.visible = false;
      }
    }

    // 2. Update Explosions
    for (let i = 0; i < MAX_EXPLOSIONS; i++) {
      const group = explosionGroups.current[i];
      const light = explosionLights.current[i];
      if (!group) continue;

      if (i < explosions.length) {
        const fx = explosions[i];
        const progress = Math.min(1, fx.lifetime / fx.maxLifetime);
        const opacity = Math.max(0, 1 - progress);
        const scale = (fx.scale || 1.8) * (1 + progress * 1.8);

        group.visible = true;
        group.position.set(fx.position.x, fx.position.y, fx.position.z);
        group.scale.set(scale, scale, scale);

        group.children.forEach((child) => {
          if (child instanceof THREE.Mesh && child.material) {
            const mat = child.material as THREE.MeshBasicMaterial;
            mat.opacity = opacity * 0.88;
            if (fx.color) mat.color.set(fx.color);
          }
        });

        if (light) {
          light.intensity = 3.5 * opacity;
        }
      } else {
        group.visible = false;
      }
    }

    // 3. Update Sparks / Impacts
    for (let i = 0; i < MAX_SPARKS; i++) {
      const mesh = sparkMeshes.current[i];
      if (!mesh) continue;

      if (i < sparks.length) {
        const fx = sparks[i];
        const progress = Math.min(1, fx.lifetime / fx.maxLifetime);
        const opacity = Math.max(0, 1 - progress);
        const scale = (fx.scale || 1.0) * (0.8 + progress * 1.2);

        mesh.visible = true;
        mesh.position.set(fx.position.x, fx.position.y, fx.position.z);
        mesh.scale.set(scale, scale, scale);
        mesh.rotation.y += 0.2;

        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = opacity * 0.95;
        mat.color.set(fx.color || '#fef08a');
      } else {
        mesh.visible = false;
      }
    }
  });

  return (
    <group name="effects_root">
      {/* 1. Muzzle Flash Pool */}
      {Array.from({ length: MAX_MUZZLES }).map((_, i) => (
        <mesh
          key={`muzzle_pool_${i}`}
          ref={(el) => {
            if (el) muzzleMeshes.current[i] = el;
          }}
          visible={false}
        >
          <sphereGeometry args={[1.1, 8, 8]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.9} depthWrite={false} />
        </mesh>
      ))}

      {/* 2. Explosion Pool */}
      {Array.from({ length: MAX_EXPLOSIONS }).map((_, i) => (
        <group
          key={`expl_pool_${i}`}
          ref={(el) => {
            if (el) explosionGroups.current[i] = el;
          }}
          visible={false}
        >
          {/* Outer blast envelope */}
          <mesh scale={2.2}>
            <dodecahedronGeometry args={[1.5, 0]} />
            <meshBasicMaterial color="#f97316" transparent opacity={0.8} depthWrite={false} />
          </mesh>
          {/* Inner core */}
          <mesh scale={1.4}>
            <dodecahedronGeometry args={[1.2, 0]} />
            <meshBasicMaterial color="#ef4444" transparent opacity={0.9} depthWrite={false} />
          </mesh>
          <pointLight
            ref={(el) => {
              if (el) explosionLights.current[i] = el;
            }}
            color="#f97316"
            distance={22}
            intensity={3.0}
          />
        </group>
      ))}

      {/* 3. Spark Debris Pool */}
      {Array.from({ length: MAX_SPARKS }).map((_, i) => (
        <mesh
          key={`spark_pool_${i}`}
          ref={(el) => {
            if (el) sparkMeshes.current[i] = el;
          }}
          visible={false}
        >
          <octahedronGeometry args={[0.7, 0]} />
          <meshBasicMaterial color="#fef08a" transparent opacity={0.95} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};
